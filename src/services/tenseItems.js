// Whole sentences so time markers, auxiliaries and participles change together.
// Context is shown before the answer. The explanation is revealed after grading.
const items=[
  [
    "I get up at seven.",
    ["I got up at seven.","I was getting up at seven.","I used to get up at seven."],
    "Opisujesz swój obecny, codzienny zwyczaj.",
    "Present Simple opisuje rutynę. „Used to” mówi o dawnym nawyku."
  ],
  [
    "I'm wearing a blue shirt.",
    ["I wore a blue shirt.","I'll wear a blue shirt.","I was wearing a blue shirt."],
    "Mówisz o tym, co masz na sobie w tej chwili.",
    "Present Continuous wskazuje, że masz tę koszulę na sobie teraz."
  ],
  [
    "She's trying on a dress.",
    ["She tried on a dress.","She was trying on a dress.","She'll try on a dress."],
    "Widzisz ją teraz w przymierzalni.",
    "„She's trying on” opisuje czynność trwającą właśnie teraz."
  ],
  [
    "It's raining now.",
    ["It was raining then.","It will rain later.","It rained earlier."],
    "Patrzysz przez okno i opisujesz pogodę.",
    "„Now” odnosi się do chwili mówienia. Deszcz właśnie pada."
  ],
  [
    "I was cooking when you called.",
    ["I had finished cooking when you called.","I started cooking when you called.","I was about to start cooking when you called."],
    "Telefon zadzwonił w trakcie gotowania.",
    "Past Continuous opisuje trwającą czynność. Krótsze zdarzenie, „you called”, jest w Past Simple."
  ],
  [
    "We went there on foot.",
    ["We go there on foot.","We used to go there on foot.","We will go there on foot."],
    "Opowiadasz o jednej zakończonej wycieczce.",
    "„Went” to Past Simple od „go”. Chodzi o jedną wyprawę, a nie zwyczaj."
  ],
  [
    "I was at the library.",
    ["I'm at the library.","I'll be at the library.","I'm going to the library."],
    "Odpowiadasz na pytanie o wczorajsze popołudnie.",
    "„Was” wskazuje miejsce pobytu w zakończonym okresie w przeszłości."
  ],
  [
    "I've had a cough since Monday.",
    ["I'd had a cough since Monday.","I had a cough on Monday.","I'll probably have a cough until Monday."],
    "Dziś nadal kaszlesz.",
    "Present Perfect łączy poniedziałek z chwilą obecną. „I'd had” oznacza „I had had” i wymaga przeszłego punktu odniesienia."
  ],
  [
    "I've just washed the dishes.",
    ["I'd just washed the dishes.","I'm just about to wash the dishes.","I'm washing the dishes."],
    "Informujesz domowników o efekcie widocznym teraz.",
    "„I've just washed” oznacza, że czynność dopiero co się zakończyła. „I'd just washed” odnosi ją do innego momentu w przeszłości."
  ],
  [
    "I haven't done the laundry yet.",
    ["I hadn't done the laundry yet.","I won't do the laundry today.","I didn't do the laundry yesterday."],
    "Opisujesz stan na tę chwilę.",
    "Present Perfect z „yet” obejmuje okres do teraz. Past Perfect z „yet” obejmowałby okres do tamtej chwili."
  ],
  [
    "We've already had lunch.",
    ["We'd already had lunch.","We're having lunch.","We're about to have lunch."],
    "Ktoś właśnie zaprasza was na lunch. Odpowiadasz, że jesteście już po posiłku.",
    "„We've already had” odnosi się do obecnej sytuacji. „We'd already had” oznacza, że posiłek był już za wami w pewnym momencie w przeszłości."
  ],
  [
    "By the time I arrived, the shop had closed.",
    ["By now, the shop has closed.","By the time I arrive, the shop will have closed.","By the time I arrived, the shop was closing."],
    "Wspominasz wczorajszy powrót z pracy.",
    "Past Perfect „had closed” oznacza, że sklep zamknięto przed twoim przyjściem. „Has closed” odnosi się do teraz, a „was closing” do zamykania w toku."
  ],
  [
    "I've lived here for three years.",
    ["I'd lived here for three years.","I lived here for three years.","I'll live here for three years."],
    "Nadal tu mieszkasz i liczysz czas do dzisiaj.",
    "Present Perfect opisuje okres trwający do teraz. „I lived” przedstawia go jako zakończony, a „I'd lived” liczy go do chwili w przeszłości."
  ],
  [
    "I've been waiting for a reply for a week.",
    ["I'd been waiting for a reply for a week.","I waited for a reply for a week.","I'll wait for a reply for a week."],
    "Wciąż czekasz na odpowiedź.",
    "Present Perfect Continuous podkreśla trwanie czynności do teraz. „I'd been waiting” wymagałoby spojrzenia z przeszłości."
  ],
  [
    "He told me he had lost the key.",
    ["He told me he was about to lose the key.","He told me he would lose the key.","He tells me he has lost the key."],
    "Wczoraj opowiedział ci o wcześniejszym zdarzeniu.",
    "Najpierw zgubił klucz, potem ci o tym powiedział. „Had lost” wskazuje zdarzenie wcześniejsze niż „told”."
  ],
  [
    "I used to live above a bakery.",
    ["I live above a bakery.","I'm moving in above a bakery.","I'll live above a bakery."],
    "Od dawna mieszkasz już gdzie indziej.",
    "„Used to live” opisuje dawny stan, który już nie trwa."
  ],
  [
    "By Friday, I'll have finished the course.",
    ["By Friday, I had finished the course.","By Friday, I'll have started the course.","By Friday, I'll still be working on the course."],
    "Mówisz o nadchodzącym piątku.",
    "Future Perfect „will have finished” przedstawia kurs jako ukończony najpóźniej w wyznaczonym momencie w przyszłości."
  ],
  [
    "This time tomorrow, we'll be flying over Italy.",
    ["This time yesterday, we were flying over Italy.","This time tomorrow, we'll have flown over Italy.","We're flying over Italy right now."],
    "Wyobrażasz sobie lot, który będzie wtedy w toku.",
    "Future Continuous opisuje czynność trwającą w określonym momencie w przyszłości. Future Perfect wskazywałby, że przelot nad Włochami będzie już za wami."
  ],
  [
    "Demand has been rising steadily since March.",
    ["Demand had been rising steadily since March.","Demand rose steadily until March.","Demand will rise steadily from March onwards."],
    "Opisujesz trend, który obserwujesz do dziś.",
    "„Has been rising” łączy początek wzrostu z teraźniejszością. „Had been rising” wskazuje na okres do pewnego momentu w przeszłości."
  ],
  [
    "Hardly had we sat down when the alarm went off.",
    ["Hardly had the alarm gone off when we sat down.","Hardly had we stood up when the alarm went off.","Hardly had we sat down when the alarm stopped."],
    "Odtwarzasz kolejność dwóch wydarzeń.",
    "Po „hardly” na początku zdania stosujemy inwersję. „Had we sat down” wskazuje, co stało się tuż przed uruchomieniem alarmu."
  ],
  [
    "Never before had she spoken so openly.",
    ["Never before has she spoken so openly.","She often spoke so openly.","She will never speak so openly again."],
    "Porównujesz jej wystąpienie sprzed lat z tym, co wydarzyło się wcześniej.",
    "„Had she spoken” wyznacza granicę w przeszłości. „Has she spoken” oznaczałoby porównanie z perspektywy dzisiejszego dnia."
  ],
  [
    "I wish I had taken your advice.",
    ["I wish I hadn't taken your advice.","I wish I could take your advice now.","I wish you had taken my advice."],
    "Żałujesz własnej decyzji podjętej w przeszłości.",
    "Po „I wish” Past Perfect wyraża żal dotyczący przeszłości. „Had taken” oznacza tutaj, że rady wtedy nie posłuchałem."
  ],
  [
    "If I had taken that job, I'd be living abroad now.",
    ["If I took that job, I'd move abroad next year.","If I had taken that job, I'd have moved back by now.","If I take that job, I'll live abroad."],
    "Łączysz dawną decyzję z jej hipotetycznym skutkiem dzisiaj.",
    "W tym mieszanym okresie warunkowym „had taken” dotyczy przeszłości, a „would be living” opisuje wyobrażoną teraźniejszość."
  ],
  [
    "Had I known the risks, I would have declined.",
    ["Had I known the risks, I would have accepted.","Had I known the risks, I would still be undecided.","Had I declined, I would have learned about the risks."],
    "Rozważasz inną decyzję w sytuacji, która już się zakończyła.",
    "„Had I known” zastępuje „If I had known”. „Would have declined” opisuje hipotetyczny skutek w przeszłości."
  ]
];

export const tenseItems=new Map(items.map(([answer,wrong,context,why])=>[answer,{wrong,context,why}]));

export function tenseFor(card){
  return /^en(?:-|$)/i.test(card.language) ? tenseItems.get(card.answer.trim()) : undefined;
}
