export function parseCommand(command) {
  const segments = [];
  let words = [];
  let word = null;
  let quote = null;
  const result = { segments, substitution: false, writes: false };

  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endSegment = () => {
    endWord();
    if (words.length) segments.push(words);
    words = [];
  };

  for (let i = 0; i < command.length; i++) {
    const char = command[i];
    const next = command[i + 1];
    if (quote === "'") {
      if (char === "'") quote = null;
      else word += char;
      continue;
    }
    if (char === '`' || (char === '$' && next === '(')) result.substitution = true;
    if (char === '\\' && next !== undefined) {
      i++;
      if (next !== '\n') word = (word ?? '') + (quote && !'"\\$`'.includes(next) ? `\\${next}` : next);
      continue;
    }
    if (quote === '"') {
      if (char === '"') quote = null;
      else word += char;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      word ??= '';
    } else if (char === '>' || char === '<') {
      const rest = command.slice(i);
      const harmless = rest.match(/^>>?\s*\/dev\/null(?=$|[\s;&|)])|^>&[12](?=$|[\s;&|)])/);
      if (harmless) {
        if (/^\d$/.test(word ?? '')) word = null;
        i += harmless[0].length - 1;
      } else if (char === '>') {
        result.writes = true;
      } else if (next === '(') {
        result.substitution = true;
      }
      endWord();
    } else if (/[;|&\n(){}]/.test(char) && !(/[{}]/.test(char) && word !== null)) {
      endSegment();
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word = (word ?? '') + char;
    }
  }
  endSegment();
  return result;
}

export function gitSubcommand(words) {
  if (words[0] !== 'git') return null;
  let i = 1;
  while (i < words.length) {
    if (words[i] === '-C') i += 2;
    else if (words[i] === '--no-pager') i += 1;
    else break;
  }
  return { name: words[i] ?? '', args: words.slice(i + 1) };
}

export function readHookInput(readFileSync) {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
}
