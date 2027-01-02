// Copies of the same card can come from several selected packs.
export function sameCard(a,b,language){
  return a.answer===b.answer && a.hint===b.hint &&
    (a.studyLanguage||language)===(b.studyLanguage||language);
}

export function takeCard(pool,card,language){
  const remaining=[], taken=[];
  for(const entry of pool){
    (sameCard(entry,card,language)?taken:remaining).push(entry);
  }
  return {remaining,taken};
}
