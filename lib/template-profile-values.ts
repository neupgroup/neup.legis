// Flatten saved profile data under the read-only profile namespace.
export function getTemplateProfileValues(profile: unknown): Record<string, string> {
  const values: Record<string, string> = {};

  // Walk nested objects and expose their leaf values using the placeholder path.
  function visit(value: unknown, path: string[]) {
    if (Array.isArray(value)) {
      if (path.length) values[['profile', ...path].join('.')] = value.map((item) => String(item)).join(', ');
      return;
    }
    if (value && typeof value === 'object') {
      for (const [key, nested] of Object.entries(value)) visit(nested, [...path, key]);
      return;
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      const keyPath = [...path];
      values[['profile', ...keyPath].join('.')] = String(value);
      // `np` is a common template locale alias for Nepali; account profiles store `ne`.
      if (keyPath[keyPath.length - 1] === 'ne') {
        keyPath[keyPath.length - 1] = 'np';
        values[['profile', ...keyPath].join('.')] = String(value);
      }
    }
  }

  visit(profile, []);
  return values;
}

// Resolve supported non-fillable universal date tokens from the generation date.
export function getUniversalTemplateValues(body: string, now: Date): Record<string, string> {
  const names = new Set(Array.from(body.matchAll(/\{\{\{\s*(universal\.[a-zA-Z0-9_.-]+)\s*\}\}\}/g), (match) => match[1]));
  const values: Record<string, string> = {};
  const formatDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  for (const name of names) {
    if (name === 'universal.date') values[name] = formatDate(now);
    else if (name === 'universal.date.day') values[name] = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(now);
    else if (name === 'universal.date.month') values[name] = new Intl.DateTimeFormat(undefined, { month: 'long' }).format(now);
    else if (name === 'universal.date.year') values[name] = new Intl.DateTimeFormat('en', { year: 'numeric' }).format(now);
    else {
      const offset = name.match(/^universal\.date\.(?:plus|minus)\.?([0-9]+)(?:\.days?)?$/);
      if (!offset) continue;
      const days = Number(offset[1]) * (name.includes('.minus') ? -1 : 1);
      const shifted = new Date(now);
      shifted.setDate(shifted.getDate() + days);
      values[name] = formatDate(shifted);
    }
  }
  return values;
}
