// Each bracket holds the expected phrase, followed by three deliberately wrong alternatives.
// Keep the original answer as the key so edited or missing course cards cannot be misgraded.
const templates = [
  // A1
  "What [time|day|year|month] is it?",
  "I get up at [seven|six|eleven|eight].",
  "She has [breakfast|lunch|dinner|a snack] at home.",
  "He goes to school [by bus|by train|on foot|by bike].",
  "The cat is [under|on|behind|beside] the bed.",
  "I don't drink [coffee|tea|milk|juice].",
  "There are [two|three|four|five] shops here.",
  "We meet on [Fridays|Mondays|Thursdays|Tuesdays].",
  // A2
  "My room is [as big as|twice as big as|bigger than|not as big as] yours.",
  "How many [eggs|apples|tomatoes|potatoes] do we need?",
  "We went there [on foot|by car|by train|by bus].",
  "Did you [find|lose|charge|break] your phone?",
  "I was [cooking|cleaning|eating|shopping] when you called.",
  "I've had a cough since [Monday|Sunday|Tuesday|Friday].",
  "You [don't have to|mustn't|should|have to] stay.",
  "I haven't [done the laundry|washed the dishes|made the bed|taken out the trash] yet.",
  // B1
  "If I were you, I'd ask for [a refund|a replacement|a discount|an explanation].",
  "We won't get in [unless|even if|just because|if] we book ahead.",
  "They asked me [where I lived|who I lived with|how long I had lived there|why I lived there].",
  "I used to live [above|behind|next to|opposite] a bakery.",
  "The screen was [damaged|lost|replaced|stolen] in transit.",
  "I've lived here for [three years|three months|thirteen years|thirty years].",
  "Could you tell me how to [return|repair|replace|order] it?",
  "If it rains, we'll [stay indoors|go outside|leave early|come back later].",
  // B2
  "You [needn't have bought any|should have bought more|must have bought some|couldn't have bought any] milk.",
  "I'm [used to working|afraid of working|tired of working|opposed to working] under pressure.",
  "I wish I [had taken|had ignored|had asked for|had never heard] your advice.",
  "Sales rose [by ten percent|to ten percent|by a tenth of a percent|to a tenth of a percent].",
  "By Friday, I'll have [finished|started|dropped|postponed] the course.",
  "The benefits [outweigh|are outweighed by|fall short of|barely match] the risks in this case.",
  "We can agree [provided that|unless|even if|regardless of whether] delivery is included.",
  "I'd rather you [didn't share these figures yet|shared these figures immediately|checked these figures again|published these figures today].",
  // C1
  "Only later did we [realize|forget|explain|discuss] what was at stake.",
  "Rarely have I [seen|shown|demanded|rewarded] such dedication.",
  "Hardly had we [sat down|stood up|left the building|fallen asleep] when the alarm went off.",
  "The evidence is [suggestive rather than conclusive|conclusive rather than suggestive|neither suggestive nor conclusive|both suggestive and conclusive].",
  "The latter study [calls the former into question|is called into question by the former|corroborates the former|builds on the former].",
  "The reforms [fell short of|lived up to|went beyond|changed] expectations.",
  "Had I known the risks, I [would have declined|would have accepted|might have hesitated|would not have declined].",
  "I wouldn't [go so far as to|hesitate to|be the first to|be the only one to] call it a failure.",
  // C2
  "She was [less angry than disappointed|more angry than disappointed|as angry as she was disappointed|neither angry nor disappointed].",
  "The irony was [not lost on|lost on|overlooked by|entirely missed by] her.",
  "The analogy [obscures more than it illuminates|illuminates more than it obscures|obscures as much as it illuminates|illuminates without obscuring].",
  "He [stopped just short of|went so far as|refrained entirely from|made a point of] accusing her of lying.",
  "The prose is [spare without being austere|austere without being spare|as spare as it is austere|neither spare nor austere].",
  "The accounts diverge [less over facts than over motives|more over facts than over motives|over facts but not over motives|as much over facts as over motives].",
  "The dates [tally, but the sequence of events does not|do not tally, but the sequence of events does|tally, as does the sequence of events|do not tally, nor does the sequence of events].",
  "The distinction is one of [degree, not of kind|kind, not of degree|both degree and kind|neither degree nor kind].",
];

export const placementItems=new Map(templates.map(template=>{
  const [,prefix,slot,suffix]=template.match(/^(.*?)\[(.+)\](.*)$/);
  const [answer,...wrong]=slot.split('|').map(value=>prefix+value+suffix);
  return [answer,wrong];
}));
