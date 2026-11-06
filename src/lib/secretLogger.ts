export interface LogEntry {
  id: string;
  timestamp: string; // HH:mm:ss.SSS
  timeMs: number;
  type: 'log' | 'info' | 'warn' | 'error' | 'request' | 'response' | 'network_error' | 'system';
  category: 'console' | 'network' | 'error' | 'system';
  title: string;
  details?: any;
  method?: string;
  url?: string;
  status?: number;
  durationMs?: number;
  stack?: string;
}

type LogListener = (entry: LogEntry) => void;
type ClearListener = () => void;

class SecretLogger {
  private logs: LogEntry[] = [];
  private listeners: LogListener[] = [];
  private clearListeners: ClearListener[] = [];
  private isInitialized = false;
  private origConsole = {
    log: console.log,
    info: console.info,
    warn: console.warn,
    error: console.error,
    debug: console.debug,
  };
  private origFetch = typeof window !== 'undefined' && typeof window.fetch === 'function' ? window.fetch.bind(window) : null;

  init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Load persisted logs from sessionStorage if available
    try {
      const saved = sessionStorage.getItem('hero_secret_logs');
      if (saved) {
        this.logs = JSON.parse(saved);
      }
    } catch (e) {
      // Ignore
    }

    this.interceptConsole();
    this.interceptFetch();
    this.interceptXhr();
    this.interceptGlobalErrors();

    this.addLog({
      type: 'system',
      category: 'system',
      title: '⚡ Secret Code Log Engine Initialized & Active',
      details: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        url: window.location.href,
        time: new Date().toISOString()
      }
    });
  }

  private interceptConsole() {
    const self = this;

    console.log = (...args: any[]) => {
      self.origConsole.log.apply(console, args);
      self.addLog({
        type: 'log',
        category: 'console',
        title: self.formatArgsToTitle(args),
        details: args.length > 1 ? args : args[0]
      });
    };

    console.info = (...args: any[]) => {
      self.origConsole.info.apply(console, args);
      self.addLog({
        type: 'info',
        category: 'console',
        title: self.formatArgsToTitle(args),
        details: args.length > 1 ? args : args[0]
      });
    };

    console.warn = (...args: any[]) => {
      self.origConsole.warn.apply(console, args);
      self.addLog({
        type: 'warn',
        category: 'console',
        title: self.formatArgsToTitle(args),
        details: args.length > 1 ? args : args[0]
      });
    };

    console.error = (...args: any[]) => {
      self.origConsole.error.apply(console, args);
      const stack = args.find(a => a instanceof Error)?.stack;
      self.addLog({
        type: 'error',
        category: 'error',
        title: self.formatArgsToTitle(args),
        details: args.length > 1 ? args : args[0],
        stack
      });
    };
  }

  private interceptFetch() {
    const self = this;
    if (!self.origFetch) return;

    const wrappedFetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      const startTime = performance.now();
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : (input as Request).url;
      const method = init?.method || (input instanceof Request ? input.method : 'GET');
      
      let reqBody: any = null;
      if (init?.body) {
        try {
          reqBody = typeof init.body === 'string' ? JSON.parse(init.body) : String(init.body);
        } catch {
          reqBody = String(init.body);
        }
      }

      self.addLog({
        type: 'request',
        category: 'network',
        title: `[FETCH OUTGOING] ${method.toUpperCase()} ${url}`,
        method: method.toUpperCase(),
        url,
        details: {
          headers: init?.headers,
          body: reqBody
        }
      });

      try {
        const response = await self.origFetch!(input, init);
        const durationMs = Math.round(performance.now() - startTime);

        let respBody: any = '[Unparseable body]';
        try {
          const clone = response.clone();
          const text = await clone.text();
          try {
            respBody = JSON.parse(text);
          } catch {
            respBody = text.length > 800 ? text.substring(0, 800) + '... (truncated)' : text;
          }
        } catch {
          respBody = '[Response stream consumed]';
        }

        self.addLog({
          type: response.ok ? 'response' : 'network_error',
          category: response.ok ? 'network' : 'error',
          title: `[FETCH ${response.status}] ${method.toUpperCase()} ${url}`,
          method: method.toUpperCase(),
          url,
          status: response.status,
          durationMs,
          details: {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            responseBody: respBody
          }
        });

        return response;
      } catch (err: any) {
        const durationMs = Math.round(performance.now() - startTime);
        self.addLog({
          type: 'network_error',
          category: 'error',
          title: `[FETCH FAILED] ${method.toUpperCase()} ${url}`,
          method: method.toUpperCase(),
          url,
          durationMs,
          details: {
            errorName: err?.name || 'FetchError',
            message: err?.message || String(err),
            stack: err?.stack
          },
          stack: err?.stack
        });
        throw err;
      }
    };

    try {
      (window as any).fetch = wrappedFetch;
    } catch {
      try {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          writable: true,
          configurable: true,
        });
      } catch (e) {
        // Safe fallback if window.fetch cannot be overwritten in restricted iframe sandboxes
      }
    }
  }

  private interceptXhr() {
    const self = this;
    const XHR = window.XMLHttpRequest;
    const origOpen = XHR.prototype.open;
    const origSend = XHR.prototype.send;

    XHR.prototype.open = function (method: string, url: string | URL, ...rest: any[]) {
      (this as any)._secretLogMethod = method;
      (this as any)._secretLogUrl = String(url);
      (this as any)._secretLogStartTime = performance.now();
      return origOpen.apply(this, [method, url, ...rest] as any);
    };

    XHR.prototype.send = function (body?: any) {
      const method = ((this as any)._secretLogMethod || 'GET').toUpperCase();
      const url = (this as any)._secretLogUrl || '';

      self.addLog({
        type: 'request',
        category: 'network',
        title: `[XHR OUTGOING] ${method} ${url}`,
        method,
        url,
        details: { body }
      });

      this.addEventListener('load', function () {
        const durationMs = Math.round(performance.now() - ((this as any)._secretLogStartTime || performance.now()));
        let respData: any = this.responseText;
        try { respData = JSON.parse(this.responseText); } catch {}

        self.addLog({
          type: this.status >= 200 && this.status < 400 ? 'response' : 'network_error',
          category: this.status >= 200 && this.status < 400 ? 'network' : 'error',
          title: `[XHR ${this.status}] ${method} ${url}`,
          method,
          url,
          status: this.status,
          durationMs,
          details: {
            status: this.status,
            response: respData
          }
        });
      });

      this.addEventListener('error', function (e) {
        self.addLog({
          type: 'network_error',
          category: 'error',
          title: `[XHR ERROR] ${method} ${url}`,
          method,
          url,
          details: e
        });
      });

      return origSend.apply(this, [body] as any);
    };
  }

  private interceptGlobalErrors() {
    const self = this;
    window.addEventListener('error', (event) => {
      self.addLog({
        type: 'error',
        category: 'error',
        title: `[UNHANDLED ERROR] ${event.message || 'Window Error'}`,
        details: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error?.message || String(event.error)
        },
        stack: event.error?.stack
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      self.addLog({
        type: 'error',
        category: 'error',
        title: `[UNHANDLED PROMISE REJECTION] ${event.reason?.message || String(event.reason)}`,
        details: {
          reason: event.reason
        },
        stack: event.reason?.stack
      });
    });
  }

  private formatArgsToTitle(args: any[]): string {
    if (!args || args.length === 0) return '[empty log]';
    return args.map(a => {
      if (typeof a === 'string') return a;
      if (a instanceof Error) return `${a.name}: ${a.message}`;
      try {
        const str = JSON.stringify(a);
        return str.length > 150 ? str.substring(0, 150) + '...' : str;
      } catch {
        return String(a);
      }
    }).join(' ');
  }

  public addLog(entry: Omit<LogEntry, 'id' | 'timestamp' | 'timeMs'>): string {
    const now = new Date();
    const timeMs = now.getTime();
    const formattedTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;

    const newLog: LogEntry = {
      ...entry,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: formattedTime,
      timeMs
    };

    this.logs.unshift(newLog); // newest first
    if (this.logs.length > 100) {
      this.logs.pop(); // limit to 100 logs for lightweight memory footprint
    }

    this.listeners.forEach(fn => fn(newLog));
    return newLog.id;
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clearLogs() {
    this.logs = [];
    try { sessionStorage.removeItem('hero_secret_logs'); } catch {}
    this.clearListeners.forEach(fn => fn());
  }

  public subscribe(listener: LogListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  public subscribeClear(listener: ClearListener): () => void {
    this.clearListeners.push(listener);
    return () => {
      this.clearListeners = this.clearListeners.filter(l => l !== listener);
    };
  }
}

export const secretLogger = new SecretLogger();
// Do not auto-init on boot to save memory on lower-end devices; call secretLogger.init() only when God Mode is explicitly opened.
