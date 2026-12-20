// Speak Like a Traveler: course content (American English, American spelling: the owner's choice).
// Same day shape as Speak Like a Leader: First Take → Mouth Gym → learn → Tourist → Traveler →
// role-play → Hot Take → Traveler Line, and a Checkpoint (Leader's "Boss") at the end of each week.
// Everything spoken stays in English and is pre-recorded; the `_pt` fields are the Portuguese interface.
//
// Trip packs (Leader's industry packs): the First Take / Hot Take answers and some role-play answers
// change with the learner's trip. `byPack` holds one list per pack, same order as `suggestions`.
// Role-play: the other person (officer, agent, receptionist) speaks in the second voice (ROLE_VOICE);
// the learner answers out loud. `answer` is the model answer (a string, or one per pack).

import { TR_WEEKS234, TR_TEXTS2, TR_LINES2 } from "./traveler2.js";

export const ROLE_VOICE = "el_sarah";

export const TR_PACKS = {
  vacation: { name: "Vacation", name_pt: "Férias", hint: "Leisure trips, couples, friends", hint_pt: "Lazer, casais, amigos", photo: ["tr-vacation", "50% 40%"] },
  business: { name: "Business trip", name_pt: "Viagem a trabalho", hint: "Conferences, client visits", hint_pt: "Congressos, visitas a clientes", photo: ["tr-business", "50% 35%"] },
  family: { name: "Family trip", name_pt: "Viagem em família", hint: "Traveling with kids or parents", hint_pt: "Com filhos ou pais", photo: ["tr-family", "50% 40%"] },
  study: { name: "Study and exchange", name_pt: "Estudo e intercâmbio", hint: "Students, language courses, au pairs", hint_pt: "Estudantes, cursos de idioma, au pairs", photo: ["tr-study", "50% 35%"] },
};
export const TR_PACK_ORDER = ["vacation", "business", "family", "study"];

export const TR_WEEK_NAMES = { 1: "Getting There", 2: "Settling In", 3: "Eat, Shop, Enjoy", 4: "Handle Anything" };
export const TR_WEEK_NAMES_PT = { 1: "Chegando lá", 2: "Se instalando", 3: "Comer, comprar, curtir", 4: "Resolva qualquer coisa" };
export const TR_RANKS = ["Tourist", "Explorer", "Local", "Traveler"];
export const TR_HELLO = "Hi! Could I get a coffee, please?";

// Reading texts. "/" is a short pause, "//" a long one (as in Leader).
export const TR_TEXTS = {
  TR_BASELINE: "Good morning. My name is Alex, and this is my first trip to the United States. / I'm staying at a small hotel downtown for ten days. / On Monday, I want to visit a museum and walk through the park. / On Tuesday, I'm taking the train to the beach with two friends. / I don't need much: / a good map, comfortable shoes, and a hot coffee in the morning. / If I get lost, I'll ask for help. / People are usually friendly when you smile and speak clearly. / Thank you, and have a great day.",
  TR_DAY2: "Good morning. I'm flying to Miami today. / Here's my passport. / My last name is Morgan: / M, O, R, G, A, N. / I'd like to check one bag, please, and keep this small one with me. / Could I get a window seat? / Thank you very much.",
  TR_DAY3: "My flight number is two-eighteen. / It leaves from gate fifty, not fifteen. / Boarding starts at four forty, / and the flight takes three hours and thirty minutes. / We land at nine fifteen in the evening. / My seat is thirteen A, / and my connecting flight leaves at eleven thirty.",
  TR_CHECK1: "Welcome to Chicago. / Passengers on flight two-fifteen from Lisbon, / your bags will arrive at carousel number six. / If you have a connecting flight, please follow the signs to Terminal Three. / Taxis, buses, and the train to downtown are on the lower level. / The train leaves every ten minutes and takes about forty-five minutes. / Please keep your passport and your boarding pass with you. / Thank you, and enjoy your stay.",
};

export const TR_LINES = {
  1: "Sorry, could you say that again?",
  2: "I'd like to check one bag, please.",
  3: "Which gate does it leave from?",
  4: "I'm here on vacation for ten days.",
  5: "How do I get downtown?",
};

const pk = (vacation, business, family, study) => ({ vacation, business, family, study });

export const TR_WEEK1 = [
  {
    day: 1, title: "Your Starting Line", title_pt: "Seu ponto de partida", focus: "baseline", minutes: 15,
    summary: "Record your starting point. In 4 weeks you will hear the difference.",
    summary_pt: "Grave seu ponto de partida. Em 4 semanas, você vai ouvir a diferença.",
    prompt: {
      text: "Introduce yourself and your trip: who you are, where you're going, and why.",
      text_pt: "Apresente você e sua viagem: quem você é, para onde vai e por quê.",
      starter: "Hi, I'm Alex. I'm going to ___.",
      frame: ["Who I am", "Where I'm going", "Why, and for how long"],
      frame_pt: ["Quem eu sou", "Para onde vou", "Por quê, e por quanto tempo"],
      suggestions: ["To the person next to you on the plane", "At the hotel front desk", "To your tour guide on the first day"],
      suggestions_pt: ["Para a pessoa ao seu lado no avião", "Na recepção do hotel", "Para o guia no primeiro dia"],
      byPack: pk([
        "Hi, nice to meet you. I'm Alex. I'm going to New York for ten days. It's my first time in the United States, so I'm really excited. I want to see Central Park, visit a few museums, and eat a real New York pizza. My English isn't perfect, but I want to practice every day. What about you? Are you going home, or are you traveling too?",
        "Good evening. I have a reservation under Morgan, for seven nights. This is my first time in San Francisco. I'm here on vacation with my partner. We want to see the Golden Gate Bridge and take a boat to Alcatraz. Could you recommend a good place for dinner tonight, not too expensive? And what time is breakfast in the morning?",
        "Hi, I'm Alex. Thanks for the tour today. I'm from Brazil, and I'm here on vacation for two weeks. Yesterday I arrived in Los Angeles, and tomorrow I'm driving to San Diego. I love history and good food, so I'm happy to hear your tips. If I don't understand something, I'll ask you to say it again. Is that okay?",
      ], [
        "Hi, nice to meet you. I'm Alex. I'm going to Chicago for a conference. It's four days, but I'm staying one more day to see the city. I work in sales, so I talk to people all day, but in English it's still a challenge. I'm here to learn and to meet new clients. What about you? Are you traveling for work too?",
        "Good evening. I have a reservation under Morgan, for four nights. I'm here for a conference at the convention center. Could you tell me how far it is from the hotel? I have a meeting at eight tomorrow morning, so I'd like a wake-up call at six thirty, please. And is there a quiet place where I can work tonight?",
        "Hi, I'm Alex. Thanks for organizing this visit. I'm from Brazil, and I'm here for three days to meet the team and visit the factory. Today I want to understand how you work and what you need from us. I'll take notes, and if I miss something, I'll ask you to repeat it. Let's start whenever you're ready.",
      ], [
        "Hi, nice to meet you. I'm Alex, and these are my two kids, Leo and Bia. We're going to Orlando for ten days. It's their first time on a long flight, so they're very excited. We want to visit the theme parks and spend a day at the beach. Sorry if they're a little loud! What about you? Are you going on vacation too?",
        "Good evening. We have a reservation under Morgan, for a family room, five nights. We're two adults and two children. Could we get a crib for the baby, please? The kids are hungry, so we'd like to know where we can eat near the hotel. And is the pool open tomorrow morning?",
        "Hi, I'm Alex, and this is my family. Thanks for the tour today. We're here on vacation for two weeks, and we arrived in Washington yesterday. My kids love history, and my parents want to see the museums. My father walks slowly, so we may need a few short breaks. Is that okay?",
      ], [
        "Hi, nice to meet you. I'm Alex. I'm going to Boston to study English for three months. It's my first time living abroad, so I'm excited and a little nervous. I'm staying with a host family, and my classes start on Monday. I want to make friends and speak English every day. What about you? Do you live in Boston?",
        "Hi, good evening. I'm Alex, and I'm a new student at the language school. I have a reservation under Morgan, for three nights, until my room at the student house is ready. Could you tell me how to get to the school from here? My first class is at nine on Monday morning.",
        "Hi, I'm Alex. Thanks for the welcome tour. I'm from Brazil, and I'm here for a six-month exchange program. I'm studying business, and I want to improve my English in real conversations. I love music and soccer, so I hope to join a club. If I speak too fast, please tell me to slow down.",
      ]),
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 45, title: "Before anything else, let's hear you", title_pt: "Antes de tudo, vamos ouvir você", baseline: "free" },
      { type: "learn", title: "Never stuck", title_pt: "Nunca travado", cards: [
        "Nobody expects perfect English from a traveler. People expect you to try, and to be polite.",
        "When you don't understand, don't freeze and don't pretend. Use a phrase that buys you time: Sorry, could you say that again? Could you speak more slowly, please?",
        "Every day you'll record the same situation twice: once before the lesson, and once after. You'll hear the difference."
      ], cards_pt: [
        "Ninguém espera um inglês perfeito de quem está viajando. As pessoas esperam que você tente e seja educado.",
        "Quando não entender, não trave e não finja que entendeu. Use uma frase que dá tempo: Sorry, could you say that again? Could you speak more slowly, please?",
        "Todo dia você vai gravar a mesma situação duas vezes: uma antes da lição e outra depois. Você vai ouvir a diferença."
      ], repeat: [{ cue: "What?", text: "Sorry, could you say that again?" }, { cue: "Too fast!", text: "Could you speak more slowly, please?" }, { cue: "I don't understand.", text: "Sorry, what does that mean?" }] },
      { type: "record", role: "read", mode: "read", script: "TR_BASELINE", seconds: 90, title: "Read this text aloud, your way", title_pt: "Leia este texto em voz alta, do seu jeito", baseline: "read" },
      { type: "line" }
    ]
  },
  {
    day: 2, title: "Check-In and Bags", title_pt: "Check-in e bagagem", focus: "letters", minutes: 17,
    summary: "Spell your name so nobody gets it wrong.",
    summary_pt: "Soletre seu nome sem ninguém errar.",
    prompt: {
      text: "Check in for your flight: say where you're going, how many bags you have, and the seat you want.",
      text_pt: "Faça o check-in do seu voo: diga para onde vai, quantas malas tem e o assento que quer.",
      starter: "Hi, I'm flying to ___.",
      frame: ["Where I'm flying", "My bags", "My seat"],
      frame_pt: ["Para onde vou", "Minhas malas", "Meu assento"],
      suggestions: ["At the airline counter", "A problem with your bag", "At the self-service machine, asking for help"],
      suggestions_pt: ["No balcão da companhia aérea", "Um problema com sua mala", "Na máquina de autoatendimento, pedindo ajuda"],
      byPack: pk([
        "Hi, good morning. I'm flying to Miami today. Here's my passport. My last name is Morgan: M, O, R, G, A, N. I'd like to check one bag, please, and I'll keep this small one with me. Could I get a window seat? It's a long flight, and I want to see the ocean. Thank you very much.",
        "Excuse me, my bag is a little heavy. It's twenty-five kilos. What can I do? Can I move some things into my carry-on? Or how much do I pay for the extra weight? I prefer to move things, if that's okay. Thank you for your help.",
        "Excuse me, could you help me, please? The machine doesn't read my passport. I tried two times. My name is Alex Morgan, and I'm flying to Miami at ten thirty. I'd like to check one bag. Can I do it here, at the counter? Thank you.",
      ], [
        "Hi, good morning. I'm flying to Chicago for a conference. Here's my passport. My last name is Morgan: M, O, R, G, A, N. I don't have any bags to check, just this carry-on and my laptop. Could I get an aisle seat, near the front? I have a tight connection in Chicago. Thank you.",
        "Excuse me, my suitcase is a little heavy. I'm carrying samples for a client. It's twenty-five kilos. How much is the extra weight? I need a receipt for my company, please. And could you put a priority tag on it? Thank you.",
        "Excuse me, could you help me, please? I checked in online, but the machine doesn't print my boarding pass. My name is Alex Morgan, flight two-eighteen to Chicago. I don't have bags to check. Can you print it for me here? Thank you.",
      ], [
        "Hi, good morning. We're flying to Orlando, two adults and two kids. Here are our passports. Our last name is Morgan: M, O, R, G, A, N. We'd like to check three bags, please. Could we sit together? The kids are six and nine, and they want the window. Thank you so much.",
        "Excuse me, one of our bags is a little heavy. It's twenty-five kilos. Can we move some things into the kids' bags? They're very light. And can we check the stroller here, or at the gate? Thank you for your patience.",
        "Excuse me, could you help us, please? The machine says we can't check in. We're four people, two adults and two children, on the flight to Orlando. Our last name is Morgan. Maybe it's because of the kids? Thank you.",
      ], [
        "Hi, good morning. I'm flying to Boston. I'm going to study English there for three months. Here's my passport and my student visa. My last name is Morgan: M, O, R, G, A, N. I'd like to check two bags, please. Could I get a window seat? Thank you.",
        "Excuse me, my bag is a little heavy. It's twenty-five kilos, because I'm moving for six months. What can I do? Can I pay for the extra weight with a card? Or can I move some books into my backpack? Thank you for your help.",
        "Excuse me, could you help me, please? The machine asks for my visa number, and I can't find it. My name is Alex Morgan, and I'm flying to Boston. I have a student visa. Here it is. Can you check it for me? Thank you.",
      ]),
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 40, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym", twisters: true },
      { type: "learn", title: "Letters people mix up", title_pt: "Letras que as pessoas confundem", cards: [
        "At the airport, people ask you to spell your name. Say each letter clearly, with a tiny pause between them.",
        "Watch the letters that sound different in English: A sounds like “ay”, E like “ee”, I like “eye”. G sounds like “jee”, and J like “jay”.",
        "If they still don't get it, use a word: M as in Mike, N as in November."
      ], cards_pt: [
        "No aeroporto, vão pedir que você soletre seu nome. Diga cada letra com clareza, com uma pausa curtinha entre elas.",
        "Atenção às letras que soam diferente em inglês: A soa como “ei”, E como “i”, I como “ai”. G soa como “dji”, e J como “djei”.",
        "Se mesmo assim não entenderem, use uma palavra: M as in Mike, N as in November."
      ], repeat: ["A, E, I.", "G and J.", "M as in Mike, N as in November."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "I want window.", text: "Could I get a window seat, please?" },
        { cue: "My bag. One.", text: "I'd like to check one bag, please." },
        { cue: "Name: Morgan.", text: "My last name is Morgan: M, O, R, G, A, N." },
        { cue: "What? I don't understand.", text: "Sorry, could you say that again?" }
      ] },
      { type: "roleplay", who: "Check-in agent", who_pt: "Atendente do check-in", title: "At the counter", title_pt: "No balcão", turns: [
        { ask: "Hi there. Where are you flying today?", ask_pt: "Para onde você vai voar hoje?", answer: pk("I'm flying to Miami.", "I'm flying to Chicago.", "We're flying to Orlando.", "I'm flying to Boston.") },
        { ask: "Can I see your passport, please?", ask_pt: "Posso ver seu passaporte?", answer: "Sure. Here you go." },
        { ask: "How many bags are you checking today?", ask_pt: "Quantas malas você vai despachar hoje?", answer: pk("Just one bag, please.", "No bags, just my carry-on.", "Three bags, please.", "Two bags, please.") },
        { ask: "Could you spell your last name for me?", ask_pt: "Pode soletrar seu sobrenome?", answer: "Sure. M, O, R, G, A, N. Morgan." },
        { ask: "Would you like a window or an aisle seat?", ask_pt: "Prefere janela ou corredor?", answer: pk("A window seat, please.", "An aisle seat, please.", "Can we sit together, please?", "A window seat, please.") }
      ] },
      { type: "record", role: "read", mode: "read", script: "TR_DAY2", seconds: 90, title: "Daily Read: every letter clear", title_pt: "Leitura do dia: cada letra clara" },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 40, title: "Hot Take: spell it clearly", title_pt: "Improviso: soletre com clareza" },
      { type: "line" }
    ]
  },
  {
    day: 3, title: "Numbers and Times", title_pt: "Números e horários", focus: "numbers", minutes: 17,
    summary: "Fifteen or fifty? One syllable can send you to the wrong gate.",
    summary_pt: "Fifteen ou fifty? Uma sílaba pode levar você ao portão errado.",
    prompt: {
      text: "Check your flight details: the flight number, the gate, the boarding time and your seat.",
      text_pt: "Confira os dados do seu voo: número do voo, portão, horário de embarque e assento.",
      starter: "Excuse me, I'm on flight ___.",
      frame: ["My flight", "Gate and time", "One question"],
      frame_pt: ["Meu voo", "Portão e horário", "Uma pergunta"],
      suggestions: ["At the gate desk", "Your flight is delayed", "Calling home before you board"],
      suggestions_pt: ["No balcão do portão", "Seu voo atrasou", "Ligando para casa antes de embarcar"],
      byPack: pk([
        "Excuse me, I'm on flight two-eighteen to Miami. My boarding pass says gate fifty, but the screen says gate fifteen. Which one is right? And what time does boarding start? I have four forty here. My seat is thirteen A. Is the flight on time? Thank you.",
        "Excuse me, the screen says our flight is delayed. We were leaving at four forty. What's the new time? Is it five fifteen or five fifty? I want to have dinner before we board, so I need to know how much time I have. Thank you so much.",
        "Hi, it's me. I'm at the airport. Everything's fine. My flight leaves at four forty, from gate fifty. We land in Miami at nine fifteen tonight, local time. The hotel is about thirty minutes from the airport. I'll send you a message when I arrive. Love you. Bye.",
      ], [
        "Excuse me, I'm on flight two-eighteen to Chicago. My boarding pass says gate fifty, but the screen says gate fifteen. Which one is right? I'm in group two. What time does boarding start? I have a connection in Chicago at eleven thirty, so the time is important. Thank you.",
        "Excuse me, the screen says our flight is delayed. We were leaving at four forty. What's the new time? I have a connecting flight at eleven thirty. If this is late, will I miss it? Can you check another connection for me, just in case? Thank you.",
        "Hi, it's Alex. I'm at the airport. My flight leaves at four forty, and I land in Chicago at nine fifteen, their time. So I'll be at the hotel around ten thirty. Tomorrow's meeting is at eight, in room thirteen, on the fourth floor. I'll call you after the meeting. Talk soon.",
      ], [
        "Excuse me, we're on flight two-eighteen to Orlando. Our boarding pass says gate fifty, but the screen says gate fifteen. Which one is right? We're traveling with two small children. Can we board early? And what time does boarding start? Thank you so much.",
        "Excuse me, the screen says our flight is delayed. We were leaving at four forty. What's the new time? Is it five fifteen or five fifty? The kids are getting hungry and tired. Is there a place to eat near this gate? Thank you for your help.",
        "Hi, Mom, it's me. We're at the airport. Everything's fine, and the kids are happy. Our flight leaves at four forty, from gate fifty. We land in Orlando at nine fifteen tonight. The hotel is fifteen minutes away. I'll send you photos tomorrow. Love you. Bye.",
      ], [
        "Excuse me, I'm on flight two-eighteen to Boston. My boarding pass says gate fifty, but the screen says gate fifteen. Which one is right? And what time does boarding start? I have four forty here. My seat is thirteen A. Is the flight on time? Thank you.",
        "Excuse me, the screen says our flight is delayed. We were leaving at four forty. What's the new time? Is it five fifteen or five fifty? My host family is picking me up at the airport, so I need to tell them the new time. Thank you so much.",
        "Hi, it's Alex. I'm at the airport. My flight leaves at four forty, from gate fifty. I land in Boston at nine fifteen tonight. My host family is picking me up at the airport. My first class is on Monday at nine. I'll call you on the weekend. Bye.",
      ]),
      wordBank: ["thirteen", "thirty", "fifteen", "fifty", "four forty", "nine fifteen", "gate", "boarding"]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 40, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym" },
      { type: "learn", title: "Numbers that change your gate", title_pt: "Números que mudam o seu portão", cards: [
        "Thirteen or thirty? Fifteen or fifty? The strong syllable tells them apart: thir-TEEN, but THIR-ty.",
        "Make the “teen” long and strong. Make the “ty” short and quick.",
        "Times: four forty is 4:40. Nine fifteen is 9:15. If you're not sure, ask: Sorry, is that one five, or five zero?"
      ], cards_pt: [
        "Thirteen ou thirty? Fifteen ou fifty? A sílaba forte faz a diferença: thir-TEEN, mas THIR-ty.",
        "Faça o “teen” longo e forte. Faça o “ty” curto e rápido.",
        "Horários: four forty é 4:40. Nine fifteen é 9:15. Se não tiver certeza, pergunte: Sorry, is that one five, or five zero?"
      ], repeat: ["Thirteen. Thirty.", "Fifteen. Fifty.", "Gate fifteen, not fifty."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Gate? Which?", text: "Which gate does it leave from?" },
        { cue: "What time?", text: "What time does boarding start?" },
        { cue: "Fifteen fifty?", text: "Sorry, is that gate fifteen or fifty?" },
        { cue: "Flight late?", text: "Is the flight on time?" }
      ] },
      { type: "roleplay", who: "Gate agent", who_pt: "Atendente do portão", title: "At the gate", title_pt: "No portão", turns: [
        { ask: "Hi. What's your flight number?", ask_pt: "Qual é o número do seu voo?", answer: "It's two-eighteen." },
        { ask: "That flight leaves from gate fifty, not fifteen.", ask_pt: "Esse voo sai do portão cinquenta, não do quinze.", answer: "Gate fifty. Thank you." },
        { ask: "Boarding starts at four forty.", ask_pt: "O embarque começa às quatro e quarenta.", answer: "Four forty. Got it, thanks." },
        { ask: "Is there anything else I can help you with?", ask_pt: "Posso ajudar em mais alguma coisa?", answer: pk("Yes. Where can I get a coffee?", "Yes. Is there Wi-Fi at the gate?", "Yes. Where are the restrooms?", "Yes. Where can I buy a snack?") }
      ] },
      { type: "record", role: "read", mode: "read", script: "TR_DAY3", seconds: 90, title: "Daily Read: every number clear", title_pt: "Leitura do dia: cada número claro" },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 40, title: "Hot Take: make the numbers clear", title_pt: "Improviso: números bem claros" },
      { type: "line" }
    ]
  },
  {
    day: 4, title: "Immigration", title_pt: "Imigração", focus: "endings", minutes: 17,
    summary: "Short, calm answers. Finish every word.",
    summary_pt: "Respostas curtas e calmas. Termine cada palavra.",
    prompt: {
      text: "Answer the immigration officer: why you're here, how long you're staying, and where.",
      text_pt: "Responda ao agente da imigração: por que você veio, quanto tempo vai ficar e onde.",
      starter: "Good afternoon. I'm here ___.",
      frame: ["Why I'm here", "How long", "Where I'm staying"],
      frame_pt: ["Por que vim", "Quanto tempo", "Onde vou ficar"],
      suggestions: ["The officer's questions", "The officer asks for more details", "At customs, with your bags"],
      suggestions_pt: ["As perguntas do agente", "O agente pede mais detalhes", "Na alfândega, com as malas"],
      byPack: pk([
        "Good afternoon. I'm here on vacation for ten days. I'm staying at the Park Hotel, downtown. I booked it two months ago. This is my first time in the United States. I'm traveling alone, and I'm flying home on the twentieth. Here's my return ticket.",
        "Yes, of course. I work as a nurse in São Paulo, and this is my vacation. I planned this trip for a year. I want to visit New York and Washington. I have my hotel booking and my return ticket here. I'm staying with friends for the last two nights.",
        "Good afternoon. No, I have nothing to declare. I only have clothes, my camera, and some gifts for friends. The gifts are chocolates from Brazil. Do I need to declare them? I don't have any fruit or meat. Thank you.",
      ], [
        "Good afternoon. I'm here on business. I'm attending a conference in Chicago. I'm staying for four days, at the Hilton, near the convention center. My company booked the hotel. Here's the invitation letter from the conference. I'm flying back on Friday.",
        "Yes, of course. I work in sales for a technology company. I'm meeting two clients and going to a conference. I'm not working for a company here; I'm only visiting. My company is paying for the trip. I have the letter here, and my return ticket.",
        "Good afternoon. No, I have nothing to declare. I have my laptop, some product samples, and my clothes. The samples are for a client meeting, and I'm taking them back home. I have a list of them here, if you need it. Thank you.",
      ], [
        "Good afternoon. We're here on vacation, with our two kids. We're staying for ten days, in a rented apartment near Orlando. We booked it four months ago. This is the kids' first time in the United States. We're flying home on the twentieth. Here are our return tickets.",
        "Yes, of course. I work as an engineer, and my wife is a teacher. We're here to visit the theme parks with our kids. We planned this trip for two years. We have the apartment booking, the park tickets, and our return tickets here.",
        "Good afternoon. No, we have nothing to declare. We have clothes, toys, and some snacks for the kids. The snacks are cookies, in closed packages. We don't have any fruit or meat. Do we need to declare the cookies? Thank you.",
      ], [
        "Good afternoon. I'm here to study English. I'm staying for three months, with a host family in Boston. My course starts on Monday. Here's my student visa and the letter from the school. I'm flying back home in June.",
        "Yes, of course. I finished college last year, and I want to improve my English for my career. The school is called Boston Language Center. I'm studying twenty hours a week. My parents are paying for the course. I have the letter and my bank statement here.",
        "Good afternoon. No, I have nothing to declare. I have clothes, books for my course, and my laptop. I also have some medicine, with the prescription from my doctor. I don't have any fruit or meat. Thank you.",
      ]),
      wordBank: ["stayed", "booked", "planned", "finished", "visited", "worked"]
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 40, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym" },
      { type: "learn", title: "Short answers, finished words", title_pt: "Respostas curtas, palavras completas", cards: [
        "The officer asks short questions. Give short, clear answers: one sentence, then stop.",
        "Finish your words: booked, planned, stayed. If the ending disappears, the meaning changes: “I book” is a plan, “I booked” is done.",
        "Look at the officer, and speak a little slower than normal. Calm sounds honest."
      ], cards_pt: [
        "O agente faz perguntas curtas. Dê respostas curtas e claras: uma frase e pronto.",
        "Termine as palavras: booked, planned, stayed. Se o final some, o sentido muda: “I book” é um plano, “I booked” já foi feito.",
        "Olhe para o agente e fale um pouco mais devagar que o normal. Calma soa sincera."
      ], repeat: ["I booked a hotel downtown.", "I planned this trip for a year.", "I'm staying for ten days."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Tourism.", text: "I'm here on vacation." },
        { cue: "Ten days.", text: "I'm staying for ten days." },
        { cue: "Hotel.", text: "I'm staying at a hotel downtown." },
        { cue: "Sorry, my English is bad…", text: "Sorry, could you speak a little more slowly?" }
      ] },
      { type: "roleplay", who: "Immigration officer", who_pt: "Agente da imigração", title: "At the immigration desk", title_pt: "Na imigração", turns: [
        { ask: "Good afternoon. What's the purpose of your visit?", ask_pt: "Qual é o motivo da sua visita?", answer: pk("I'm here on vacation.", "I'm here on business, for a conference.", "We're here on vacation, with our kids.", "I'm here to study English.") },
        { ask: "How long are you staying?", ask_pt: "Quanto tempo vai ficar?", answer: pk("Ten days.", "Four days.", "Ten days.", "Three months.") },
        { ask: "Where are you staying?", ask_pt: "Onde vai se hospedar?", answer: pk("At the Park Hotel, downtown.", "At the Hilton, near the convention center.", "In an apartment near Orlando.", "With a host family in Boston.") },
        { ask: "Have you been to the United States before?", ask_pt: "Já esteve nos Estados Unidos antes?", answer: "No, this is my first time." },
        { ask: "Do you have anything to declare?", ask_pt: "Tem algo a declarar?", answer: "No, nothing to declare." }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 40, title: "Hot Take: short, calm, finished", title_pt: "Improviso: curto, calmo e completo" },
      { type: "line" }
    ]
  },
  {
    day: 5, title: "Arrival", title_pt: "Chegada", focus: "stress", minutes: 17,
    summary: "Baggage, the way out, the way into the city. One syllable is the star.",
    summary_pt: "Bagagem, a saída e o caminho até a cidade. Uma sílaba é a estrela.",
    prompt: {
      text: "You just landed. Ask how to get into the city, or solve a problem with your bag.",
      text_pt: "Você acabou de pousar. Pergunte como chegar à cidade ou resolva um problema com a mala.",
      starter: "Hi, excuse me. ___",
      frame: ["What I need", "One question", "Thank you"],
      frame_pt: ["O que eu preciso", "Uma pergunta", "Agradecimento"],
      suggestions: ["At the information desk", "Your bag didn't arrive", "Your connecting flight left without you"],
      suggestions_pt: ["No balcão de informações", "Sua mala não chegou", "Você perdeu o voo de conexão"],
      byPack: pk([
        "Hi, excuse me. I just arrived, and I need to get downtown, to the Park Hotel. What's the best way? Is the train faster than a taxi? How much is the ticket, and where do I buy it? I have a big suitcase, so I prefer something simple. Thank you so much.",
        "Hi, excuse me. My bag didn't arrive. I waited at carousel six for forty minutes. I was on flight two-fifteen from Lisbon. Here's my baggage tag. It's a big blue suitcase. I'm staying at the Park Hotel downtown for ten days. Can you send it there when you find it?",
        "Hi, excuse me. My first flight was late, and I missed my connection to Miami. What can I do now? Can you put me on the next flight? I don't need a hotel, if the next flight is tonight. And my bag, does it go automatically to the new flight? Thank you.",
      ], [
        "Hi, excuse me. I just arrived, and I need to get to the convention center. What's the best way? Is a taxi faster than the train? I have a meeting at five, so I'm in a hurry. Can I pay by card in the taxi? And do I need a receipt? Thank you.",
        "Hi, excuse me. My bag didn't arrive. I waited at carousel six for forty minutes. I was on flight two-fifteen. Here's my baggage tag. It's a black suitcase with my suits for a conference. The conference starts tomorrow morning. Can you send it to the Hilton tonight?",
        "Hi, excuse me. My first flight was late, and I missed my connection to Chicago. I have an important meeting tomorrow at eight. Can you put me on the next flight? If there's nothing tonight, I need a hotel near the airport and a receipt for my company. Thank you.",
      ], [
        "Hi, excuse me. We just arrived, and we need to get to our apartment, near the theme parks. What's the best way with two kids and four bags? Is there a shuttle, or is a taxi better? Do the taxis have car seats for children? Thank you so much.",
        "Hi, excuse me. One of our bags didn't arrive. We waited at carousel six for forty minutes. We were on flight two-fifteen. Here's the baggage tag. It's a red suitcase with the kids' clothes. Can you send it to our apartment? Here's the address.",
        "Hi, excuse me. Our first flight was late, and we missed our connection to Orlando. We're four people, with two small kids. Can you put us on the next flight, all together? If it's tomorrow, we need a hotel tonight, and some food for the kids. Thank you.",
      ], [
        "Hi, excuse me. I just arrived, and I need to get to this address in Cambridge. My host family lives there. What's the best way? Is there a train, or a bus? I'm a student, so I prefer something cheap. Where do I buy the ticket? Thank you so much.",
        "Hi, excuse me. My bag didn't arrive. I waited at carousel six for forty minutes. I was on flight two-fifteen. Here's my baggage tag. It's a big green suitcase, with my books and my clothes for three months. Can you send it to my host family's address?",
        "Hi, excuse me. My first flight was late, and I missed my connection to Boston. My host family is waiting for me at the airport. Can you put me on the next flight? And can I use a phone? I need to tell them the new time. Thank you.",
      ]),
    },
    steps: [
      { type: "record", role: "cold", mode: "free", seconds: 120, target: 40, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" },
      { type: "gym" },
      { type: "learn", title: "Find the star syllable", title_pt: "Encontre a sílaba-estrela", cards: [
        "Every long word has a star syllable: HO-tel, down-TOWN, BAG-gage. Make the star longer and louder.",
        "If the star is in the wrong place, people may not recognize the word, even when every sound is right.",
        "Tap your knee on the star while you say each word."
      ], cards_pt: [
        "Toda palavra longa tem uma sílaba-estrela: HO-tel, down-TOWN, BAG-gage. Faça a estrela mais longa e mais forte.",
        "Se a estrela estiver no lugar errado, as pessoas podem não reconhecer a palavra, mesmo com todos os sons certos.",
        "Bata no joelho na sílaba-estrela enquanto diz cada palavra."
      ], repeat: ["Hotel. Downtown. Baggage.", "Airport. Ticket. Station.", "How do I get downtown?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Downtown how?", text: "How do I get downtown?" },
        { cue: "Where taxi?", text: "Where can I get a taxi?" },
        { cue: "My bag no come.", text: "My bag didn't arrive." },
        { cue: "Ticket, one.", text: "One ticket to downtown, please." }
      ] },
      { type: "roleplay", who: "Information desk", who_pt: "Balcão de informações", title: "At the information desk", title_pt: "No balcão de informações", turns: [
        { ask: "Hi, how can I help you?", ask_pt: "Olá, como posso ajudar?", answer: pk("Hi. How do I get downtown?", "Hi. How do I get to the convention center?", "Hi. How do we get to our apartment? Here's the address.", "Hi. How do I get to this address in Cambridge?") },
        { ask: "You can take the train or a taxi. The train is cheaper.", ask_pt: "Você pode pegar o trem ou um táxi. O trem é mais barato.", answer: "How long does the train take?" },
        { ask: "About forty-five minutes. It leaves every ten minutes.", ask_pt: "Uns quarenta e cinco minutos. Sai a cada dez minutos.", answer: "Great. Where do I buy a ticket?" },
        { ask: "At the machines on the lower level, next to the escalators.", ask_pt: "Nas máquinas do andar de baixo, ao lado das escadas rolantes.", answer: "Thank you so much." }
      ] },
      { type: "record", role: "hot", mode: "free", seconds: 120, target: 40, title: "Hot Take: give every long word its star", title_pt: "Improviso: dê a cada palavra longa a sua estrela" },
      { type: "line" }
    ]
  },
  {
    day: 6, title: "Checkpoint: The Immigration Desk", title_pt: "Checkpoint: A imigração", focus: "boss", minutes: 18, boss: true,
    summary: "Three rounds. Your best attempt counts. Pass it and get your first passport stamp.",
    summary_pt: "Três rodadas. Vale a sua melhor tentativa. Passe e ganhe seu primeiro carimbo no passaporte.",
    prompt: { text: "Read the airport announcement, then answer the officer.", text_pt: "Leia o aviso do aeroporto e depois responda ao agente.", frame: [], suggestions: [] },
    steps: [
      { type: "gym", twisters: true, title: "Round 1 · Speed warm-up", title_pt: "Rodada 1 · Aquecimento de velocidade" },
      { type: "record", role: "boss-read", mode: "read", script: "TR_CHECK1", seconds: 90, title: "Round 2 · The arrival announcement", title_pt: "Rodada 2 · O aviso de chegada" },
      { type: "roleplay", final: true, who: "Immigration officer", who_pt: "Agente da imigração", title: "Round 3 · Five questions in a row", title_pt: "Rodada 3 · Cinco perguntas seguidas", turns: [
        { ask: "Good evening. Passport, please. Where are you flying in from?", ask_pt: "Passaporte, por favor. De onde você está vindo?", answer: "Here you go. I'm flying in from Lisbon." },
        { ask: "And what brings you to the United States?", ask_pt: "E o que traz você aos Estados Unidos?", answer: pk("I'm here on vacation.", "I'm here on business, for a conference.", "We're here on vacation, with our kids.", "I'm here to study English.") },
        { ask: "How long will you be here?", ask_pt: "Quanto tempo vai ficar aqui?", answer: pk("Ten days. I'm flying home on the twentieth.", "Four days. I'm flying back on Friday.", "Ten days. We're flying home on the twentieth.", "Three months. I'm flying back in June.") },
        { ask: "What's the address where you're staying?", ask_pt: "Qual é o endereço onde vai ficar?", answer: pk("The Park Hotel, on Fifth Avenue.", "The Hilton, on Lake Street.", "An apartment on Palm Drive. Here's the address.", "My host family's house, on Elm Street.") },
        { ask: "How much money are you bringing with you?", ask_pt: "Quanto dinheiro você está trazendo?", answer: "About five hundred dollars, and my credit card." }
      ] },
      { type: "checkpoint" }
    ]
  }
];

// Weeks 2–4 live in traveler2.js; the app and the recording tools read the whole course from here.
Object.assign(TR_TEXTS, TR_TEXTS2);
Object.assign(TR_LINES, TR_LINES2);
export const TR_ALL = [...TR_WEEK1, ...TR_WEEKS234];
