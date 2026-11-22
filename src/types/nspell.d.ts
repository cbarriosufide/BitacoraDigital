declare module 'nspell' {
  type SpellChecker = {
    correct(word: string): boolean;
    suggest(word: string): string[];
  };

  const createSpellChecker: (dictionary: { aff: Uint8Array | string; dic: Uint8Array | string }) => SpellChecker;
  export default createSpellChecker;
}
