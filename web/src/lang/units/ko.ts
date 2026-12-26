import { type Tongue, digits, parts } from "./names.ts";

const KOREAN: Tongue = {
  lang: "ko",
  write: digits,
  group: parts("기갑", "보병", "포병", "수색"),
  books: {
    southkorean: {
      whole: { "ROK Capital Division": "수도사단", "Dummy tanks": "모의 전차" },
      kinds: { Division: "제#보병사단" },
    },
    // The North spells some words in its own way: 땅크 and 려단 for the South's 전차 and 여단.
    northkorean: {
      whole: { "766th Independent Regiment": "제766독립보병련대", "Dummy tanks": "모의땅크" },
      kinds: { Division: "제#사단", "Armoured Brigade": "제#땅크려단", "Border Brigade": "제#경비려단" },
    },
  },
};
export default KOREAN;
