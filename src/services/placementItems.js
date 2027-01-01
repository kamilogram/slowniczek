// Each bracket holds the expected phrase, followed by three deliberately wrong alternatives.
// Keep the original answer as the key so edited or missing course cards cannot be misgraded.
const templates = [
  // A1
  'What [time|day|year|month] is it?',
  'I get up [at seven|on seven|at eleven|at seventeen].',
  'She [has|have|having|is have] breakfast at home.',
  'He [goes|go|going|is go] to school by bus.',
  'The cat is [under|on|behind|beside] the bed.',
  'I [don\'t|doesn\'t|am not|not] drink coffee.',
  'There [are|is|am|be] two shops here.',
  'We meet [on Fridays|in Fridays|on Thursdays|on Tuesdays].',
  // A2
  'My room is [as big as|as big than|bigger than|not as big as] yours.',
  'How [many|much|long|often] eggs do we need?',
  'We [went|goed|gone|go] there on foot.',
  'Did you [find|found|finding|finded] your phone?',
  'I [was cooking|were cooking|was cooked|am cooking] when you called.',
  'I\'ve had a cough [since|for|until|during] Monday.',
  'You [don\'t have to|mustn\'t|should|have to] stay.',
  'I haven\'t [done|did|do|doing] the laundry yet.',
  // B1
  "If I were you, [I'd ask|I will ask|I'd asked|I'd asking] for a refund.",
  'We won\'t get in [unless|if|as long as|provided that] we book ahead.',
  'They asked me [where I lived|where did I live|where lived I|where I did lived].',
  'I used to [live|living|lived|have living] above a bakery.',
  'The screen [was damaged|was damaging|has damaging|did damaged] in transit.',
  'I\'ve lived here [for|since|during|until] three years.',
  'Could you tell me [how to return it|how do I return it|how return it|how returning it]?',
  'If it [rains|will rain|rain|would rain], we\'ll stay indoors.',
  // B2
  'You [needn\'t have bought|must have bought|should have bought|couldn\'t have bought] any milk.',
  'I\'m used to [working|work|worked|have worked] under pressure.',
  'I wish I [had taken|have taken|would took|had took] your advice.',
  'Sales rose [by ten percent|to ten percent|by a tenth of a percent|to a tenth of a percent].',
  'By Friday, I\'ll [have finished|have finish|had finished|have been finished] the course.',
  'The benefits [outweigh|are outweighed by|fall short of|barely match] the risks in this case.',
  'We can agree [provided that|unless|even if|regardless of whether] delivery is included.',
  'I\'d rather you [didn\'t share|don\'t shared|not to share|hadn\'t shared] these figures yet.',
  // C1
  'Only later [did we realize|we realized|did we realized|we did realize] what was at stake.',
  'Rarely [have I seen|I have seen|have I saw|did I seen] such dedication.',
  'Hardly had we sat down [when|than|then|that] the alarm went off.',
  'The evidence is [suggestive rather than conclusive|conclusive rather than suggestive|neither suggestive nor conclusive|both suggestive and conclusive].',
  'The latter study [calls the former into question|is called into question by the former|corroborates the former|builds on the former].',
  'The reforms [fell short of|lived up to|went beyond|exceeded] expectations.',
  'Had I known the risks, I [would have declined|would have accepted|might have accepted|would not have declined].',
  'I wouldn\'t [go so far as to|go as far than to|go so far that to|go so far for] call it a failure.',
  // C2
  'She was [less angry than disappointed|more angry than disappointed|as angry as she was disappointed|neither angry nor disappointed].',
  'The irony was [not lost on|lost on|overlooked by|entirely missed by] her.',
  'The analogy [obscures more than it illuminates|illuminates more than it obscures|obscures as much as it illuminates|illuminates without obscuring].',
  'He [stopped just short of|went so far as|refrained entirely from|made a point of] accusing her of lying.',
  'The prose is [spare without being austere|austere without being spare|as spare as it is austere|neither spare nor austere].',
  'The accounts diverge [less over facts than over motives|more over facts than over motives|over facts but not over motives|as much over facts as over motives].',
  'The dates [tally, but the sequence of events does not|do not tally, but the sequence of events does|tally, as does the sequence of events|do not tally, nor does the sequence of events].',
  'The distinction is one of [degree, not of kind|kind, not of degree|both degree and kind|neither degree nor kind].',
];

export const placementItems=new Map(templates.map(template=>{
  const [,prefix,slot,suffix]=template.match(/^(.*?)\[(.+)\](.*)$/);
  const [answer,...wrong]=slot.split('|').map(value=>prefix+value+suffix);
  return [answer,wrong];
}));
