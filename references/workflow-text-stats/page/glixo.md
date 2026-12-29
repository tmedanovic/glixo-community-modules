# Workflow text stats *extension*

Counts the words and characters of a text, as a tool a Flow and your agent can call. It uses no service and asks for
no permission.

- Package: me.workflow-text-stats
- Version: 2.1.0
- License: MIT
- Works with: Glixo 0.9.0 or later
- Listing: example

## Services

### Text stats *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: Default machine

A character is one Unicode scalar value, and a word is a run of them between white space. White space is the fixed set
U+0009 to U+000D, U+0020, U+0085, U+00A0, U+1680, U+2000 to U+200A, U+2028, U+2029, U+202F, U+205F and U+3000.

#### Count text

Counts the words and the characters of a text. Words shorter than the minimum length are left out of the word count
only. Refuses a text of more than 65,536 characters.

- Effect: read
- Takes: Text (text), the text to count
- Takes: Include whitespace (yes/no), whether white space counts as characters
- Takes: Minimum word length (number), the shortest run that counts as a word, from 1 to 128
- Returns: Word count (number), how many words
- Returns: Character count (number), how many characters

```ts
const isWhiteSpace = (scalar: number): boolean =>
  (scalar >= 0x0009 && scalar <= 0x000d) || scalar === 0x0020 || scalar === 0x0085 || scalar === 0x00a0
  || scalar === 0x1680 || (scalar >= 0x2000 && scalar <= 0x200a) || scalar === 0x2028 || scalar === 0x2029
  || scalar === 0x202f || scalar === 0x205f || scalar === 0x3000;
if (minimumWordLength < 1 || minimumWordLength > 128 || !Number.isInteger(minimumWordLength)) {
  throw "minimum_word_length_out_of_range";
}
const scalars = Array.from(text);
if (scalars.length > 65536) throw "text_too_long";
let wordCount = 0;
let characterCount = 0;
let wordLength = 0;
for (const scalar of scalars) {
  if (isWhiteSpace(scalar.codePointAt(0)!)) {
    if (includeWhitespace) characterCount += 1;
    if (wordLength >= minimumWordLength) wordCount += 1;
    wordLength = 0;
  } else {
    characterCount += 1;
    wordLength += 1;
  }
}
if (wordLength >= minimumWordLength) wordCount += 1;
return { wordCount, characterCount };
```

### Count a text *workflow*

Counts the words and characters of a text and says whether it is long. Flow draws it as steps you can open, change and
run.

- Runs on: Default machine

#### Count a text

Counts the words and the characters of a text, white space left out, and says whether it has more than 100 words.

- Effect: read
- Takes: Text (text), the text to count
- Returns: Word count (number), how many words
- Returns: Character count (number), how many characters, white space left out
- Returns: Long (yes/no), whether it has more than 100 words

```ts
const wordCount = text.split(/\s+/u).filter((word) => word.length > 0).length;
const characterCount = Array.from(text.replace(/\s+/gu, "")).length;
if (wordCount > 100) {
  log.info("The text is long");
  return { wordCount, characterCount, long: true };
} else {
  log.info("The text is short");
  return { wordCount, characterCount, long: false };
}
```
