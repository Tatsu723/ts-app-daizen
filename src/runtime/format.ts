/**
 * console.log の引数を、Node.js の表示に近い 1 行の文字列へ変換する。
 * 採点では「期待値」と「実際の値」を同じ関数で文字列化して比べるので、
 * ブラウザ（Worker）と検証スクリプト（Node.js）で必ずこの関数を使う。
 */
export function formatArgs(args: unknown[]): string {
  return args.map((a) => (typeof a === 'string' ? a : inspect(a))).join(' ');
}

const IDENT = /^[A-Za-z_$][\w$]*$/;

export function inspect(value: unknown, depth = 0, seen: Set<object> = new Set()): string {
  switch (typeof value) {
    case 'string':
      // トップレベルの文字列はそのまま表示する（formatArgs 側で処理）。ここに来るのは入れ子の文字列
      return quote(value);
    case 'number':
      return Object.is(value, -0) ? '-0' : String(value);
    case 'bigint':
      return `${value}n`;
    case 'boolean':
    case 'undefined':
      return String(value);
    case 'symbol':
      return value.toString();
    case 'function': {
      const src = Function.prototype.toString.call(value);
      if (src.startsWith('class')) return `[class ${value.name || '(anonymous)'}]`;
      return value.name ? `[Function: ${value.name}]` : '[Function (anonymous)]';
    }
  }
  if (value === null) return 'null';
  const obj = value as object;
  if (seen.has(obj)) return '[Circular]';
  if (obj instanceof Date) return isNaN(obj.getTime()) ? 'Invalid Date' : obj.toISOString();
  if (obj instanceof Error) return `${obj.name}: ${obj.message}`;
  if (obj instanceof RegExp) return String(obj);
  if (typeof (obj as Promise<unknown>).then === 'function' && obj instanceof Promise) return 'Promise { <pending> }';

  const inner = (v: unknown) => inspect(v, depth + 1, new Set([...seen, obj]));
  if (depth > 2) return Array.isArray(obj) ? '[Array]' : '[Object]';

  if (Array.isArray(obj)) {
    if (obj.length === 0) return '[]';
    const items: string[] = [];
    let holes = 0;
    for (let i = 0; i < obj.length; i++) {
      if (!(i in obj)) {
        holes++;
        continue;
      }
      if (holes) items.push(`<${holes} empty item${holes > 1 ? 's' : ''}>`);
      holes = 0;
      items.push(inner(obj[i]));
    }
    if (holes) items.push(`<${holes} empty item${holes > 1 ? 's' : ''}>`);
    return `[ ${items.join(', ')} ]`;
  }
  if (obj instanceof Map) {
    if (obj.size === 0) return 'Map(0) {}';
    const items = [...obj].map(([k, v]) => `${inner(k)} => ${inner(v)}`);
    return `Map(${obj.size}) { ${items.join(', ')} }`;
  }
  if (obj instanceof Set) {
    if (obj.size === 0) return 'Set(0) {}';
    return `Set(${obj.size}) { ${[...obj].map(inner).join(', ')} }`;
  }

  const proto = Object.getPrototypeOf(obj);
  const ctorName = proto && proto !== Object.prototype ? proto.constructor?.name : '';
  const prefix = proto === null ? '[Object: null prototype] ' : ctorName ? `${ctorName} ` : '';
  const keys = Object.keys(obj);
  if (keys.length === 0) return `${prefix}{}`;
  const items = keys.map((k) => `${IDENT.test(k) ? k : quote(k)}: ${inner((obj as Record<string, unknown>)[k])}`);
  return `${prefix}{ ${items.join(', ')} }`;
}

function quote(s: string): string {
  if (!s.includes("'")) return `'${s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')}'`;
  if (!s.includes('"')) return `"${s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')}"`;
  return `\`${s}\``;
}

/** 出力の比較用：各行末の空白と末尾の空行を無視する */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}
