import { clipboard, type WebContentsView } from 'electron'
import type { ActionResult, BrowserAction, PageContext } from '@shared/types'
import type { TabManager } from './tab-manager'

export class BrowserBridge {
  private tabManager: TabManager

  constructor(tabManager: TabManager) {
    this.tabManager = tabManager
  }

  async getPageContext(): Promise<PageContext | null> {
    const activeTab = this.tabManager.getActiveTabView()
    if (!activeTab) return null

    const { view, info } = activeTab
    if (!info.url || info.url === '' || info.url === 'orbit://newtab') {
      return {
        url: 'orbit://newtab',
        title: 'New Tab',
        metaDescription: '',
        textContent: 'Project Orbit New Tab Page',
        interactiveElements: [],
        capturedAt: Date.now()
      }
    }

    try {
      const extracted = await view.webContents.executeJavaScript(`
        (() => {
          const metaDescEl = document.querySelector('meta[name="description"]');
          const metaDescription = metaDescEl ? (metaDescEl.getAttribute('content') || '') : '';
          const bodyText = (document.body ? document.body.innerText : '')
            .replace(/\\s+/g, ' ')
            .trim()
            .slice(0, 12000);

          const popoverItems = Array.from(document.querySelectorAll(
            '[data-radix-popper-content-wrapper] [role="option"], [data-radix-popper-content-wrapper] [role="menuitem"], [data-radix-popper-content-wrapper] div, [role="listbox"] [role="option"], [role="listbox"] div, [role="menu"] [role="menuitem"], [role="menu"] div'
          ));
          const standardItems = Array.from(document.querySelectorAll(
            'a[href], button, input:not([type="hidden"]), textarea, select, [role="button"], [role="link"], [role="textbox"], [role="menuitem"], [role="option"], [contenteditable="true"]'
          ));
          const seen = new Set();
          const selectorCandidates = [...popoverItems, ...standardItems].filter((el) => {
            if (seen.has(el)) return false;
            seen.add(el);
            return true;
          });
          const interactiveElements = [];
          let index = 0;

          for (const el of selectorCandidates) {
            if (index >= 100) break;
            if (el.getAttribute('aria-hidden') === 'true') continue;
            const isMonacoInput = el.classList?.contains('inputarea') && Boolean(el.closest?.('.monaco-editor'));
            // Skip container divs inside popovers/menus that have child elements (keep leaf items like "Java")
            if (el.tagName === 'DIV' && !el.getAttribute('role') && el.children.length > 2) continue;
            const rect = el.getBoundingClientRect();
            if (!isMonacoInput && (rect.width < 4 || rect.height < 4)) continue;

            const style = window.getComputedStyle(el);
            if (!isMonacoInput && (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0')) continue;

            const rawText = (el.innerText || el.getAttribute('value') || '').replace(/\\s+/g, ' ').trim();
            if (el.tagName === 'DIV' && !el.getAttribute('role') && (!rawText || rawText.length > 40)) continue;

            el.setAttribute('data-orbit-idx', String(index));
            const tag = el.tagName.toLowerCase();
            const type = el.getAttribute('type') || el.getAttribute('role') || undefined;
            const sideHint = rect.left > window.innerWidth * 0.45 ? 'right-pane' : 'left-pane';
            const locator = el.getAttribute('data-e2e-locator');
            const text = isMonacoInput
              ? 'Code Editor (Monaco)'
              : rawText.slice(0, 80);
            const placeholder = el.getAttribute('placeholder') || undefined;
            const baseAria = el.getAttribute('aria-label') || el.getAttribute('title') || locator || '';
            const ariaLabel = baseAria ? (baseAria + ' (' + sideHint + ')') : sideHint;
            const href = el.getAttribute('href') || undefined;

            interactiveElements.push({
              index,
              tag,
              type,
              text,
              placeholder,
              ariaLabel,
              href,
              selector: '[data-orbit-idx="' + index + '"]'
            });
            index++;
          }

          return {
            url: window.location.href,
            title: document.title || '',
            metaDescription,
            textContent: bodyText,
            interactiveElements
          };
        })()
      `)

      return {
        ...extracted,
        capturedAt: Date.now()
      }
    } catch (err) {
      console.error('Failed to extract page context:', err)
      return {
        url: info.url,
        title: info.title,
        metaDescription: '',
        textContent: '',
        interactiveElements: [],
        capturedAt: Date.now()
      }
    }
  }

  async executeAction(action: BrowserAction): Promise<ActionResult> {
    const activeTab = this.tabManager.getActiveTabView()
    if (!activeTab) {
      return { success: false, message: 'No active tab available.' }
    }

    const { view, info } = activeTab

    try {
      switch (action.type) {
        case 'navigate': {
          if (!action.url) {
            return { success: false, message: 'Missing URL for navigate action.' }
          }
          this.tabManager.navigateTab(info.id, action.url)
          await this.waitForLoad(view, 12000)
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Navigated to ${pageContext?.url || action.url}`,
            pageContext: pageContext || undefined
          }
        }

        case 'new_tab': {
          const newTab = this.tabManager.createTab(action.url)
          const newView = this.tabManager.getActiveTabView()
          if (action.url && newView) {
            await this.waitForLoad(newView.view, 12000)
          }
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Opened new tab${newTab.url ? ` (${newTab.url})` : ''}`,
            pageContext: pageContext || undefined
          }
        }

        case 'back': {
          if (!view.webContents.canGoBack()) {
            return { success: false, message: 'Cannot go back further.' }
          }
          this.tabManager.goBack(info.id)
          await this.waitForLoad(view, 8000)
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: 'Navigated back.',
            pageContext: pageContext || undefined
          }
        }

        case 'click': {
          const targetSelector = this.resolveSelector(action)
          const fallbackHint = action.text || action.reason || ''
          if (!targetSelector && !fallbackHint) {
            return { success: false, message: 'Missing selector or elementIndex for click action.' }
          }

          const clicked = await view.webContents.executeJavaScript(`
            (() => {
              const sel = ${JSON.stringify(targetSelector)};
              let el = sel ? document.querySelector(sel) : null;
              if (!el && ${JSON.stringify(fallbackHint)}) {
                const hint = ${JSON.stringify(fallbackHint)}.toLowerCase();
                const candidates = Array.from(document.querySelectorAll('a, button, [role="button"], [role="menuitem"], [role="option"], input[type="submit"]'));
                el = candidates.find((c) => {
                  const txt = (c.innerText || c.getAttribute('aria-label') || c.getAttribute('value') || '').toLowerCase();
                  return txt && (txt.includes(hint) || hint.includes(txt));
                }) || null;
              }
              if (!el) return { ok: false, error: 'Element not found: ' + (sel || ${JSON.stringify(fallbackHint)}) };
              el.scrollIntoView({ behavior: 'instant', block: 'center' });
              const prevOutline = el.style.outline;
              const prevShadow = el.style.boxShadow;
              el.style.outline = '2px solid #5c7cfa';
              el.style.boxShadow = '0 0 12px rgba(92, 124, 250, 0.7)';
              setTimeout(() => { el.style.outline = prevOutline; el.style.boxShadow = prevShadow; }, 700);
              const r = el.getBoundingClientRect();
              const x = Math.round(r.left + r.width / 2);
              const y = Math.round(r.top + r.height / 2);
              if (x <= 0 || y <= 0) {
                el.click();
              }
              return { ok: true, x, y, text: (el.innerText || el.getAttribute('aria-label') || el.tagName).slice(0, 60) };
            })()
          `)

          if (!clicked.ok) {
            return { success: false, message: clicked.error }
          }

          if (clicked.x > 0 && clicked.y > 0) {
            view.webContents.focus()
            view.webContents.sendInputEvent({ type: 'mouseDown', x: clicked.x, y: clicked.y, button: 'left', clickCount: 1 })
            view.webContents.sendInputEvent({ type: 'mouseUp', x: clicked.x, y: clicked.y, button: 'left', clickCount: 1 })
          }

          await this.waitForLoad(view, 4000)
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Clicked ${clicked.text || targetSelector}`,
            pageContext: pageContext || undefined
          }
        }

        case 'type': {
          const targetSelector = this.resolveSelector(action)
          const text = action.text ?? ''
          const shouldSubmit = Boolean(action.submit)

          // Special handling for Google Sheets canvas grid: trusted click + F2 + insertText + Return
          const currentUrl = view.webContents.getURL() || info.url
          if (currentUrl.includes('docs.google.com/spreadsheets/')) {
            const cellRect = await view.webContents.executeJavaScript(`
              (() => {
                const isGridFocused = document.activeElement && (
                  document.activeElement.tagName === 'TEXTAREA' ||
                  document.activeElement.classList?.contains('cell-input') ||
                  document.activeElement.tagName === 'BODY' ||
                  document.activeElement.closest?.('#waffle-grid-container')
                );
                const canvas = document.querySelector('#waffle-grid-container canvas, .grid-container canvas, canvas');
                const r = canvas ? canvas.getBoundingClientRect() : null;
                return {
                  needsClick: !isGridFocused || (document.activeElement && document.activeElement.tagName === 'INPUT'),
                  x: r ? Math.round(r.left + 55) : 95,
                  y: r ? Math.round(r.top + 25) : 240
                };
              })()
            `).catch(() => ({ needsClick: true, x: 120, y: 250 }))

            view.webContents.focus()
            if (cellRect.needsClick) {
              view.webContents.sendInputEvent({ type: 'mouseDown', x: cellRect.x, y: cellRect.y, button: 'left', clickCount: 1 })
              view.webContents.sendInputEvent({ type: 'mouseUp', x: cellRect.x, y: cellRect.y, button: 'left', clickCount: 1 })
              await this.sleep(150)
            }

            // Press F2 to open the active cell editor, insert text, then press Return to commit & move down
            view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'F2' })
            view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'F2' })
            await this.sleep(120)
            await view.webContents.insertText(text)
            await this.sleep(80)
            if (shouldSubmit) {
              view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' })
              view.webContents.sendInputEvent({ type: 'char', keyCode: '\r' })
              view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' })
              await this.sleep(300)
            }
            const pageContext = await this.getPageContext()
            return {
              success: true,
              message: `Entered "${text}" into Google Sheets cell${shouldSubmit ? ' + Enter' : ''}`,
              pageContext: pageContext || undefined
            }
          }

          const typed = await view.webContents.executeJavaScript(`
            (() => {
              const sel = ${JSON.stringify(targetSelector)};
              const rawText = ${JSON.stringify(text)};
              let el = sel ? document.querySelector(sel) : null;
              if ((!el || (rawText.includes('\\n') && !el.closest?.('.monaco-editor'))) && document.querySelector('.monaco-editor textarea.inputarea')) {
                el = document.querySelector('.monaco-editor textarea.inputarea');
              }
              if (!el) {
                el = document.querySelector('.monaco-editor textarea.inputarea, input[type="search"], input[name="q"], input[name="search"], textarea, input[type="text"]');
              }
              if (!el) return { ok: false, error: 'Input not found: ' + (sel || 'auto') };
              el.scrollIntoView({ behavior: 'instant', block: 'center' });
              const prevOutline = el.style.outline;
              el.style.outline = '2px solid #5c7cfa';
              setTimeout(() => { el.style.outline = prevOutline; }, 700);
              el.focus();
              const isMonaco = el.classList?.contains('inputarea') || Boolean(el.closest?.('.monaco-editor'));
              if (isMonaco) {
                const monacoApi = window.monaco;
                if (monacoApi?.editor?.getModels) {
                  const models = monacoApi.editor.getModels();
                  if (models && models.length > 0 && typeof models[0].setValue === 'function') {
                    models[0].setValue(${JSON.stringify(text)});
                    return { ok: true };
                  }
                }
                const editorSurface = el.closest?.('.monaco-editor')?.querySelector?.('.view-lines') || el.closest?.('.monaco-editor') || el;
                const r = editorSurface.getBoundingClientRect();
                return { ok: true, useMonacoPaste: true, x: Math.round(r.left + Math.min(80, r.width / 2)), y: Math.round(r.top + Math.min(40, r.height / 2)) };
              }
              if (el instanceof HTMLInputElement) {
                const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                if (setter) setter.call(el, ${JSON.stringify(text)});
                else el.value = ${JSON.stringify(text)};
              } else if (el instanceof HTMLTextAreaElement) {
                const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
                if (setter) setter.call(el, ${JSON.stringify(text)});
                else el.value = ${JSON.stringify(text)};
              } else if (el.isContentEditable) {
                const r = el.getBoundingClientRect();
                return { ok: true, useMonacoPaste: true, x: Math.round(r.left + Math.min(40, r.width / 2)), y: Math.round(r.top + Math.min(20, r.height / 2)) };
              } else if ('value' in el) {
                el.value = ${JSON.stringify(text)};
              }
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
              if (${JSON.stringify(shouldSubmit)}) {
                const form = el.closest('form');
                if (form) {
                  try { form.requestSubmit ? form.requestSubmit() : form.submit(); } catch {}
                }
              }
              return { ok: true };
            })()
          `)

          if (typed.useMonacoPaste) {
            const prevClipboard = clipboard.readText()
            view.webContents.focus()
            if (typed.x > 0 && typed.y > 0) {
              view.webContents.sendInputEvent({ type: 'mouseDown', x: typed.x, y: typed.y, button: 'left', clickCount: 1 })
              view.webContents.sendInputEvent({ type: 'mouseUp', x: typed.x, y: typed.y, button: 'left', clickCount: 1 })
              await this.sleep(120)
            }
            view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'A', modifiers: ['control'] })
            view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'A', modifiers: ['control'] })
            await this.sleep(60)
            view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Backspace' })
            view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Backspace' })
            await this.sleep(60)
            clipboard.writeText(text)
            view.webContents.paste()
            await this.sleep(250)
            clipboard.writeText(prevClipboard)
          }

          if (!typed.ok) {
            // Fallback for canvas-based apps (Google Sheets, Docs, Excel Online) using native key input
            view.webContents.focus()
            await view.webContents.insertText(text)
            if (shouldSubmit) {
              view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Return' })
              view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Return' })
              await this.sleep(350)
            }
            const pageContext = await this.getPageContext()
            return {
              success: true,
              message: `Typed "${text}" via keyboard input${shouldSubmit ? ' + Enter' : ''}`,
              pageContext: pageContext || undefined
            }
          }

          if (shouldSubmit) {
            view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' })
            view.webContents.sendInputEvent({ type: 'char', keyCode: '\r' })
            view.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' })
            await this.waitForLoad(view, 5000)
          } else {
            await this.sleep(400)
          }
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Typed into ${targetSelector || 'input'}${shouldSubmit ? ' and submitted' : ''}`,
            pageContext: pageContext || undefined
          }
        }

        case 'select': {
          const targetSelector = this.resolveSelector(action)
          const val = action.value ?? action.text ?? ''
          if (!targetSelector) {
            return { success: false, message: 'Missing selector or elementIndex for select action.' }
          }
          const selected = await view.webContents.executeJavaScript(`
            (() => {
              const el = document.querySelector(${JSON.stringify(targetSelector)});
              if (!el || !(el instanceof HTMLSelectElement)) return { ok: false, error: 'Select element not found' };
              const target = ${JSON.stringify(val)}.toLowerCase();
              const opt = Array.from(el.options).find(o => o.value.toLowerCase() === target || o.text.toLowerCase().includes(target));
              if (!opt) return { ok: false, error: 'Option not found: ' + ${JSON.stringify(val)} };
              el.value = opt.value;
              el.dispatchEvent(new Event('change', { bubbles: true }));
              return { ok: true, chosen: opt.text };
            })()
          `)
          if (!selected.ok) return { success: false, message: selected.error }
          await this.sleep(400)
          const pageContext = await this.getPageContext()
          return { success: true, message: `Selected ${selected.chosen}`, pageContext: pageContext || undefined }
        }

        case 'press_key': {
          const rawKey = action.key || 'Enter'
          const key = rawKey === 'Return' ? 'Enter' : rawKey
          view.webContents.sendInputEvent({ type: 'keyDown', keyCode: key })
          if (key === 'Enter') {
            view.webContents.sendInputEvent({ type: 'char', keyCode: '\r' })
          }
          view.webContents.sendInputEvent({ type: 'keyUp', keyCode: key })
          await this.waitForLoad(view, 3000)
          const pageContext = await this.getPageContext()
          return { success: true, message: `Pressed ${key}`, pageContext: pageContext || undefined }
        }

        case 'scroll': {
          const dir = action.direction || 'down'
          await view.webContents.executeJavaScript(`
            (() => {
              const d = ${JSON.stringify(dir)};
              if (d === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
              else if (d === 'bottom') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
              else if (d === 'up') window.scrollBy({ top: -Math.round(window.innerHeight * 0.75), behavior: 'smooth' });
              else window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior: 'smooth' });
            })()
          `)
          await this.sleep(450)
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Scrolled ${dir}`,
            pageContext: pageContext || undefined
          }
        }

        case 'extract': {
          const targetSelector = this.resolveSelector(action)
          const extracted = await view.webContents.executeJavaScript(`
            (() => {
              const sel = ${JSON.stringify(targetSelector)};
              const root = sel ? document.querySelector(sel) : document.body;
              if (!root) return '';
              return (root.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 8000);
            })()
          `)
          return {
            success: true,
            message: 'Extracted page data',
            extractedData: extracted
          }
        }

        case 'wait': {
          const ms = Math.min(Math.max(action.ms || 1000, 100), 5000)
          await this.sleep(ms)
          const pageContext = await this.getPageContext()
          return {
            success: true,
            message: `Waited ${ms}ms`,
            pageContext: pageContext || undefined
          }
        }

        case 'done': {
          return {
            success: true,
            message: action.summary || 'Task completed.'
          }
        }

        default:
          return { success: false, message: `Unsupported action type: ${String(action.type)}` }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      return { success: false, message: `Action error: ${msg}` }
    }
  }

  async captureScreenshot(): Promise<string | null> {
    const activeTab = this.tabManager.getActiveTabView()
    if (!activeTab) return null
    try {
      const image = await activeTab.view.webContents.capturePage()
      return image.toDataURL()
    } catch (err) {
      console.error('Failed to capture screenshot:', err)
      return null
    }
  }

  private resolveSelector(action: BrowserAction): string | null {
    if (action.selector && action.selector.trim() !== '') {
      return action.selector.trim()
    }
    if (action.elementIndex !== undefined && action.elementIndex !== null) {
      const idx = Number(action.elementIndex)
      if (!Number.isNaN(idx)) {
        return `[data-orbit-idx="${idx}"]`
      }
    }
    return null
  }

  private waitForLoad(view: WebContentsView, timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        view.webContents.removeListener('did-finish-load', done)
        view.webContents.removeListener('did-stop-loading', done)
        clearTimeout(timer)
        setTimeout(resolve, 600)
      }
      const timer = setTimeout(done, timeoutMs)
      view.webContents.once('did-finish-load', done)
      view.webContents.once('did-stop-loading', done)
    })
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
