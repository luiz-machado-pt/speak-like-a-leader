// Speak Like a Traveler: Weeks 2–4 (Days 7–24). Same shapes as js/traveler.js (see the notes there).
// Week 2 · Settling In (hotel, directions, getting around), Week 3 · Eat, Shop, Enjoy (connected speech),
// Week 4 · Handle Anything (strangers, phone calls, problems), and Day 24, the Final Checkpoint.
// A role-play turn may name its own speaker (`who`), for the chained Travel Day on Day 24.

const pk = (vacation, business, family, study) => ({ vacation, business, family, study });

export const TR_TEXTS2 = {
  TR_DAY7: "Good evening. I have a reservation under Morgan, / for five nights. / Could I get a room on a high floor, / away from the elevator? / What time is breakfast, / and is it included? / Can I leave my bag here tomorrow after checkout? / Thank you. That's very kind of you.",
  TR_DAY10: "Could you take me to two-fifty Market Street, please? / That's two, five, zero. / It's near the corner of Market and Third. / How much will it be, more or less? / Could you stop here for a minute? / I need to pick up a friend. / Keep the change. Thanks for the ride.",
  TR_DAY13: "Hi! Could I get a large iced latte to go, / with oat milk, please? / And one of those blueberry muffins. / No, that's all, thanks. / Can I pay with a card? / Oh, and could I get a little more ice? / Thank you. Have a good one!",
  TR_DAY15: "Excuse me, could we get the check, please? / I think there's a mistake. / We had two pastas and one salad, / but there are three pastas here. / The total should be fifty-four dollars, / not seventy-two. / Could we split it in two, please? / Thanks so much. Dinner was great.",
  TR_DAY20: "Hi, I'd like to book a table for two, / at eight o'clock on Friday. / The name is Morgan: / M, O, R, G, A, N. / My number is five, five, five, / two, one, eight, / four, six, nine, zero. / Could we sit outside, if possible? / So that's Friday at eight, for two. / Perfect. Thank you.",
  TR_DAY22: "Hi, I need something for a headache, please. / It started this morning, / and it's getting worse. / I also have a sore throat / and a little fever. / I'm not allergic to anything. / How many should I take, / and how often? / Can I take it with food? / Thank you for your help.",
};

export const TR_LINES2 = {
  7: "I have a reservation under my name.",
  8: "Excuse me, the AC in my room isn't working.",
  9: "Is it walking distance?",
  10: "Could you take me to this address?",
  11: "Is this the right train for the airport?",
  13: "Could I get a latte to go?",
  14: "I'm allergic to nuts. Is this dish okay?",
  15: "Could we get the check, please?",
  16: "Do you have this in a medium?",
  17: "What do you recommend?",
  19: "So, what brings you here?",
  20: "I'd like to book a table for two at eight.",
  21: "My bag didn't arrive. What should I do?",
  22: "I need something for a headache.",
  23: "Can you help me, please? I lost my passport.",
};

const cold = { type: "record", role: "cold", mode: "free", seconds: 120, target: 40, title: "First Take", title_pt: "Primeira tentativa (sem ensaio)" };
const hot = (title, title_pt) => ({ type: "record", role: "hot", mode: "free", seconds: 120, target: 40, title, title_pt });
const read = (script, title, title_pt) => ({ type: "record", role: "read", mode: "read", script, seconds: 90, title, title_pt });

export const TR_WEEKS234 = [
  // ================= Week 2 · Settling In =================
  {
    day: 7, title: "Hotel Check-In", title_pt: "Check-in no hotel", focus: "polite", minutes: 17,
    summary: "Could I, Can I, I'd like: three ways to sound polite without sounding nervous.",
    summary_pt: "Could I, Can I, I'd like: três jeitos de soar educado sem soar nervoso.",
    prompt: {
      text: "Check in at your hotel and ask two questions about it.",
      text_pt: "Faça o check-in no hotel e faça duas perguntas sobre ele.",
      starter: "Hi, good evening. I have a reservation under ___.",
      frame: ["My reservation", "Question 1", "Question 2"],
      frame_pt: ["Minha reserva", "Pergunta 1", "Pergunta 2"],
      suggestions: ["At the front desk", "Your room isn't ready yet", "Asking for something extra"],
      suggestions_pt: ["Na recepção", "Seu quarto ainda não está pronto", "Pedindo algo a mais"],
      byPack: pk([
        "Hi, good evening. I have a reservation under Morgan, for five nights. Here's my passport. Could I get a room on a high floor, with a view? I'd like to know what time breakfast is, and if it's included. And can I use the pool tonight? Thank you so much.",
        "Hi, good afternoon. I have a reservation under Morgan, but I arrived early. Is my room ready? If not, could I leave my bags here and go for a walk? What time can I check in? And could you call me when the room is ready? Thanks a lot.",
        "Hi, excuse me. I'm in room four-twelve. Could I get two more towels, please? And I'd like an extra pillow, if possible. Can I also ask for a late checkout on Sunday? My flight is at six in the evening. Thank you very much.",
      ], [
        "Hi, good evening. I have a reservation under Morgan, for four nights. My company booked it. Here's my passport and my company card. Could I get a quiet room, please? I'd like to know if there's a business center. And what time does breakfast start? I have an early meeting.",
        "Hi, good afternoon. I have a reservation under Morgan, but I arrived early, straight from the airport. Is my room ready? I have a call in one hour, so I need a quiet place to work. Can I use the lobby, or is there a meeting room? Thanks a lot.",
        "Hi, excuse me. I'm in room four-twelve. Could I get an iron, please? I have a presentation tomorrow, and my shirt is a mess. I'd also like a wake-up call at six thirty. And can I get a receipt for my company at checkout? Thank you.",
      ], [
        "Hi, good evening. We have a reservation under Morgan, for a family room, five nights. Here are our passports. Could we get a room near the elevator? We have a stroller. I'd like to know what time breakfast is, and if kids eat free. And is the pool heated?",
        "Hi, good afternoon. We have a reservation under Morgan, but we arrived early, and the kids are very tired. Is our room ready? If not, can we leave our bags here? Is there a place where the kids can rest, or play a little? Thank you for your help.",
        "Hi, excuse me. We're in room four-twelve. Could we get a crib for the baby, please? And I'd like two extra blankets. Can I also ask for a late checkout on Sunday? Our flight is in the evening, and the kids need a nap. Thank you so much.",
      ], [
        "Hi, good evening. I'm Alex. I have a room in the dorm, for three months. My school sent me this letter. Here's my passport. Could I get the Wi-Fi password, please? I'd like to know where the kitchen is. And what time does the front door close at night?",
        "Hi, good afternoon. I have a reservation under Morgan, at the hostel, for three nights. I arrived early. Is my bed ready? If not, can I leave my backpack in a locker? I'd like to see the city a little. What time can I check in? Thanks a lot.",
        "Hi, excuse me. I'm in room four-twelve. Could I get a key for the laundry room, please? I'd also like to know where I can buy a bus pass. And can I get mail here? My family wants to send me a package. Thank you.",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Polite, not nervous", title_pt: "Educado, sem nervosismo", cards: [
        "Three short starters make any request polite: Could I, Can I, and I'd like. You don't need more than that.",
        "“I want a towel” sounds like an order. “Could I get a towel, please?” sounds friendly. Same towel.",
        "Skip the long apologies. One “please” and one “thank you” are enough, with a smile in your voice."
      ], cards_pt: [
        "Três começos curtos deixam qualquer pedido educado: Could I, Can I e I'd like. Você não precisa de mais que isso.",
        "“I want a towel” soa como uma ordem. “Could I get a towel, please?” soa simpático. É a mesma toalha.",
        "Pule as desculpas longas. Um “please” e um “thank you” bastam, com um sorriso na voz."
      ], repeat: ["Could I get a towel, please?", "Can I leave my bag here?", "I'd like a quiet room, please."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Reservation. Morgan.", text: "Hi, I have a reservation under Morgan." },
        { cue: "I want towels.", text: "Could I get two more towels, please?" },
        { cue: "Breakfast what time?", text: "What time is breakfast?" },
        { cue: "Bag here, possible?", text: "Can I leave my bag here after checkout?" }
      ] },
      { type: "roleplay", who: "Hotel receptionist", who_pt: "Recepcionista do hotel", title: "At the front desk", title_pt: "Na recepção", turns: [
        { ask: "Good evening! Welcome. Are you checking in?", ask_pt: "Boa noite! Bem-vindo. Vai fazer o check-in?", answer: "Yes. I have a reservation under Morgan." },
        { ask: "Let me see. Five nights, is that right?", ask_pt: "Deixa eu ver. Cinco noites, certo?", answer: pk("Yes, that's right. Five nights.", "No, it's four nights, until Friday.", "Yes, five nights, in a family room.", "No, it's three nights, please.") },
        { ask: "Could I see your passport and a credit card, please?", ask_pt: "Pode me mostrar seu passaporte e um cartão de crédito?", answer: "Sure. Here you go." },
        { ask: "Is there anything else I can help you with?", ask_pt: "Posso ajudar em mais alguma coisa?", answer: pk("Yes. What time is breakfast?", "Yes. Could I get a wake-up call at six thirty?", "Yes. Could we get a crib for the baby?", "Yes. Could I get the Wi-Fi password?") },
        { ask: "Here's your key. You're in room four-twelve, on the fourth floor.", ask_pt: "Aqui está sua chave. Você está no quarto 412, no quarto andar.", answer: "Four-twelve. Thank you so much." }
      ] },
      read("TR_DAY7", "Daily Read: polite and clear", "Leitura do dia: educado e claro"),
      hot("Hot Take: three polite requests", "Improviso: três pedidos educados"),
      { type: "line" }
    ]
  },
  {
    day: 8, title: "Problems in the Room", title_pt: "Problemas no quarto", focus: "complain", minutes: 17,
    summary: "Excuse me, the problem, the request. Polite, short, and they fix it.",
    summary_pt: "Com licença, o problema, o pedido. Educado, curto, e eles resolvem.",
    prompt: {
      text: "Something is wrong with your room. Call the front desk: say the problem and what you need.",
      text_pt: "Algo está errado no seu quarto. Ligue para a recepção: diga o problema e o que você precisa.",
      starter: "Hi, this is room ___. Excuse me, ___.",
      frame: ["Excuse me", "The problem", "What I need"],
      frame_pt: ["Com licença", "O problema", "O que eu preciso"],
      suggestions: ["The AC and the noise", "The room isn't what you booked", "Nothing changed after your first call"],
      suggestions_pt: ["O ar-condicionado e o barulho", "O quarto não é o que você reservou", "Nada mudou depois da primeira ligação"],
      byPack: pk([
        "Hi, this is room four-twelve. Excuse me, the AC in my room isn't working. It's very hot, and I can't sleep. Also, the room next to us is very noisy. Could someone check the AC tonight? Or could we move to another room? A quiet one, please. Thank you.",
        "Hi, excuse me. I booked a room with an ocean view, but my room looks at the parking lot. Here's my reservation confirmation. Could I change to a room with a view, please? If that's not possible today, could I change tomorrow? Thank you for checking.",
        "Hi, this is room four-twelve again. I called an hour ago about the AC. It's still not working, and nobody came. I understand you're busy, but it's very hot. Could you send someone now, or give us another room? Thank you.",
      ], [
        "Hi, this is room four-twelve. Excuse me, the AC in my room isn't working, and the Wi-Fi is very slow. I have a video call with a client in thirty minutes. Could someone fix the Wi-Fi quickly? Or is there a quiet room downstairs where I can work? Thank you.",
        "Hi, excuse me. My company booked a room with a desk, but there's no desk in my room. I need to work tonight. Could I change to a room with a desk? If not, could you bring a table and a good chair? Thank you for your help.",
        "Hi, this is room four-twelve again. I called an hour ago about the Wi-Fi. It's still not working, and my client is waiting. Could you send someone now? If it's not possible, I'd like to talk to the manager, please. Thank you.",
      ], [
        "Hi, this is room four-twelve. Excuse me, the AC in our room isn't working, and the kids can't sleep. It's very hot. Also, the shower has no hot water. Could someone come and check it tonight? Or could we move to another family room? Thank you.",
        "Hi, excuse me. We booked a family room with two beds, but this room has only one bed. We're four people. Here's our reservation confirmation. Could we change to the right room, please? If not, could you bring an extra bed for the kids?",
        "Hi, this is room four-twelve again. I called an hour ago about the AC. It's still not working, and my baby is crying. I know it's late. Could you send someone now, or give us another room? Thank you for understanding.",
      ], [
        "Hi, this is room four-twelve. Excuse me, the heater in my room isn't working, and it's very cold tonight. Also, the window doesn't close. Could someone come and check it? I have class early tomorrow, so I need to sleep. Thank you.",
        "Hi, excuse me. I booked a single room in the dorm, but my key opens a shared room with two other beds. Here's my reservation. Could you check it, please? If there's a mistake, could I get the single room tomorrow?",
        "Hi, this is room four-twelve again. I called this morning about the heater. It's still not working, and nobody came. It's very cold. Could you send someone today? If not, could I get an extra blanket, please? Thank you.",
      ]),
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Excuse me, problem, request", title_pt: "Com licença, problema, pedido", cards: [
        "A good complaint has three parts: Excuse me + the problem + what you need. “Excuse me, the AC isn't working. Could someone check it?”",
        "Don't start with “Sorry to bother you.” You're not bothering anyone: you're a guest, and they want to help.",
        "Keep your voice calm and friendly. Calm and clear gets things fixed faster than angry and long."
      ], cards_pt: [
        "Uma boa reclamação tem três partes: Excuse me + o problema + o que você precisa. “Excuse me, the AC isn't working. Could someone check it?”",
        "Não comece com “Sorry to bother you”. Você não está incomodando ninguém: você é hóspede, e eles querem ajudar.",
        "Mantenha a voz calma e simpática. Calmo e claro resolve mais rápido do que bravo e longo."
      ], repeat: ["Excuse me, the AC isn't working.", "The room next to us is very noisy.", "Could someone check it, please?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Sorry, sorry… AC… problem…", text: "Excuse me, the AC in my room isn't working." },
        { cue: "No hot water.", text: "There's no hot water in the shower." },
        { cue: "Other room?", text: "Could we move to another room, please?" },
        { cue: "Nobody came!", text: "I called an hour ago, and nobody came." }
      ] },
      { type: "roleplay", who: "Front desk", who_pt: "Recepção", title: "Calling the front desk", title_pt: "Ligando para a recepção", turns: [
        { ask: "Front desk, this is Emma. How can I help you?", ask_pt: "Recepção, aqui é a Emma. Como posso ajudar?", answer: "Hi, this is room four-twelve. The AC in my room isn't working." },
        { ask: "I'm sorry to hear that. Did you try the remote control?", ask_pt: "Sinto muito. Você tentou o controle remoto?", answer: "Yes, I did. It still doesn't work." },
        { ask: "Okay. I can send someone from maintenance in about twenty minutes.", ask_pt: "Certo. Posso mandar alguém da manutenção em uns vinte minutos.", answer: "Twenty minutes. Okay, thank you." },
        { ask: "Is there anything else?", ask_pt: "Mais alguma coisa?", answer: pk("Yes. The room next door is very noisy.", "Yes. The Wi-Fi is very slow.", "Yes. There's no hot water in the shower.", "Yes. The window doesn't close.") },
        { ask: "I'm so sorry. Would you like to move to a different room?", ask_pt: "Sinto muito. Gostaria de mudar de quarto?", answer: "Yes, please. A quiet room, if possible." }
      ] },
      hot("Hot Take: problem, then request", "Improviso: problema, depois pedido"),
      { type: "line" }
    ]
  },
  {
    day: 9, title: "Directions", title_pt: "Direções", focus: "listening", minutes: 17,
    summary: "The hard part isn't asking. It's understanding the answer. Repeat it back.",
    summary_pt: "O difícil não é perguntar. É entender a resposta. Repita para conferir.",
    prompt: {
      text: "Ask a stranger the way to a place, then repeat the directions back to check.",
      text_pt: "Pergunte a um desconhecido como chegar a um lugar e repita as direções para conferir.",
      starter: "Excuse me, how do I get to ___?",
      frame: ["Where I want to go", "Is it far?", "Repeat it back"],
      frame_pt: ["Aonde quero ir", "É longe?", "Repetir para conferir"],
      suggestions: ["On the street, with a map", "You're lost, and your phone is dead", "Asking at a store or café"],
      suggestions_pt: ["Na rua, com um mapa", "Você se perdeu, e o celular descarregou", "Perguntando numa loja ou café"],
      byPack: pk([
        "Excuse me, how do I get to the art museum? Is it walking distance? Okay, so I go straight for two blocks, then turn left at the church, and it's on the right, across from the park. Is that right? Great. Thank you so much.",
        "Excuse me, sorry. I think I'm lost, and my phone is dead. I'm looking for the Park Hotel, on Fifth Avenue. Is it far from here? So, back to the corner, turn right, and walk three blocks. Is that right? Thank you, you're very kind.",
        "Hi, excuse me. Could you tell me how to get to the beach? Is it walking distance, or should I take a bus? Okay, ten minutes on foot. Straight down this street, past the bank, and then left at the light. Thank you very much.",
      ], [
        "Excuse me, how do I get to the convention center? Is it walking distance? Okay, so I go straight for two blocks, then turn left at the bank, and it's the big glass building on the right. Is that right? Perfect. Thank you.",
        "Excuse me, sorry. I think I'm lost, and my phone is dead. I have a meeting at two on Lake Street, number three-fifteen. Is it far from here? So, back to the corner, turn right, and walk three blocks. Is that right? Thank you so much.",
        "Hi, excuse me. Could you tell me where I can find a pharmacy near here? I need something before my meeting. Okay, straight down this street, past the hotel, and it's on the left, next to the coffee shop. Thank you very much.",
      ], [
        "Excuse me, how do we get to the children's museum? Is it walking distance with a stroller? Okay, so we go straight for two blocks, then turn left at the church, and it's on the right, next to the park. Is that right? Thank you so much.",
        "Excuse me, sorry. We're a little lost, and my phone is dead. We're looking for the Sunset Inn, on Ocean Drive. Is it far from here? So, back to the corner, turn right, and walk three blocks. Is that right? Thank you, you're very kind.",
        "Hi, excuse me. Could you tell me where the nearest playground is? My kids need to run a little. Okay, straight down this street, past the bank, and left at the light. Five minutes. Perfect. Thank you very much.",
      ], [
        "Excuse me, how do I get to the university library? Is it walking distance? Okay, so I go straight for two blocks, then turn left at the church, and it's the brick building on the right. Is that right? Great. Thank you so much.",
        "Excuse me, sorry. I think I'm lost, and my phone is dead. I'm looking for Elm Street. My host family lives there, at number twenty-two. Is it far from here? So, back to the corner, turn right, and walk three blocks. Is that right? Thank you.",
        "Hi, excuse me. Could you tell me where the language school is? It's called Boston Language Center. Okay, straight down this street, past the bank, and it's on the left, on the second floor. Thank you very much.",
      ]),
      wordBank: ["straight", "turn left", "turn right", "block", "corner", "across from", "next to", "past"]
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Understand the answer", title_pt: "Entenda a resposta", cards: [
        "Directions use a few words again and again: straight, left, right, block, corner, across from, next to, past.",
        "Don't try to understand everything. Catch the key words: how many blocks, left or right, and a landmark (a church, a bank, a park).",
        "Then repeat it back: “So, two blocks, then left at the church?” If you're wrong, they'll correct you. That's the point."
      ], cards_pt: [
        "Direções usam poucas palavras, várias vezes: straight, left, right, block, corner, across from, next to, past.",
        "Não tente entender tudo. Pegue as palavras-chave: quantos quarteirões, esquerda ou direita, e um ponto de referência (uma igreja, um banco, um parque).",
        "Depois repita: “So, two blocks, then left at the church?” Se estiver errado, vão corrigir você. É para isso."
      ], repeat: ["Go straight for two blocks.", "Turn left at the church.", "It's across from the park."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Museum where?", text: "Excuse me, how do I get to the museum?" },
        { cue: "Far?", text: "Is it walking distance?" },
        { cue: "Uh-huh, uh-huh… (nodding, lost)", text: "So, two blocks, then left. Is that right?" },
        { cue: "Too fast!", text: "Sorry, could you say that more slowly?" }
      ] },
      { type: "roleplay", who: "A local", who_pt: "Um morador", title: "Follow the directions", title_pt: "Siga as direções", turns: [
        { ask: "Sure. The museum? Go straight down this street for two blocks.", ask_pt: "Claro. O museu? Siga reto por esta rua por dois quarteirões.", answer: "Straight for two blocks. Okay." },
        { ask: "Then turn left at the church.", ask_pt: "Depois vire à esquerda na igreja.", answer: "Left at the church." },
        { ask: "Walk past the bank, and it's on your right, across from the park.", ask_pt: "Passe o banco, e fica à sua direita, em frente ao parque.", answer: "Past the bank, on the right, across from the park." },
        { ask: "It's about ten minutes on foot.", ask_pt: "Dá uns dez minutos a pé.", answer: "So, two blocks, left at the church, past the bank, on the right. Is that right?" },
        { ask: "That's it! You got it.", ask_pt: "Isso! Entendeu certinho.", answer: "Great. Thank you so much!" }
      ] },
      hot("Hot Take: ask, then repeat it back", "Improviso: pergunte e repita para conferir"),
      { type: "line" }
    ]
  },
  {
    day: 10, title: "Taxi and Rideshare", title_pt: "Táxi e aplicativo", focus: "numbers2", minutes: 17,
    summary: "Addresses, numbers and prices, said so the driver gets them the first time.",
    summary_pt: "Endereços, números e preços, ditos para o motorista entender de primeira.",
    prompt: {
      text: "Take a taxi: give the address, ask the price, and ask the driver to stop somewhere.",
      text_pt: "Pegue um táxi: dê o endereço, pergunte o preço e peça para o motorista parar em algum lugar.",
      starter: "Hi. Could you take me to ___?",
      frame: ["The address", "The price", "A stop"],
      frame_pt: ["O endereço", "O preço", "Uma parada"],
      suggestions: ["In a taxi from the airport", "Your rideshare driver can't find you", "The driver takes the wrong way"],
      suggestions_pt: ["Num táxi saindo do aeroporto", "O motorista do aplicativo não encontra você", "O motorista pega o caminho errado"],
      byPack: pk([
        "Hi. Could you take me to the Park Hotel, please? It's at two-fifty Fifth Avenue. That's two, five, zero. How much will it be, more or less? Okay, about forty dollars. Can I pay with a card? And could you stop at a pharmacy on the way? Just two minutes.",
        "Hi, it's Alex, your passenger. I can't see your car. I'm at Door four, Arrivals, next to the coffee shop. I'm wearing a red jacket, and I have a big blue suitcase. Your car is a white Toyota, right? Okay, I'll wait here. Thank you.",
        "Excuse me, I think this is the wrong way. My hotel is downtown, and the map says we're going north. Could you check the address again? It's two-fifty Fifth Avenue. Okay, no problem. Thank you for checking.",
      ], [
        "Hi. Could you take me to the convention center, please? The entrance on Lake Street, number three-fifteen. How long will it take? I have a meeting at nine. And how much will it be, more or less? Can I pay with a card and get a receipt? Thank you.",
        "Hi, it's Alex, your passenger. I can't see your car. I'm in front of the Hilton, at the main entrance, next to the flags. I'm wearing a dark suit, and I have a laptop bag. Your car is a black Honda, right? Okay, I'll wait here. Thanks.",
        "Excuse me, I think this is the wrong way. The convention center is south, and the map says we're going north. Could you check the address again? It's three-fifteen Lake Street. I'm in a hurry. Thank you.",
      ], [
        "Hi. Could you take us to the Sunset Inn, please? It's at fifteen Ocean Drive. That's one, five. We're four people, with two kids and four bags. Is there space? Do you have a car seat? And how much will it be, more or less? Thank you.",
        "Hi, it's Alex, your passenger. We can't see your car. We're at Door four, Arrivals, next to the coffee shop. We're a family of four, with a stroller and four bags. Your car is a gray minivan, right? Okay, we'll wait here. Thank you.",
        "Excuse me, I think this is the wrong way. Our hotel is near the beach, and the map says we're going away from it. Could you check the address again? It's fifteen Ocean Drive. Okay, no problem. Thank you for checking.",
      ], [
        "Hi. Could you take me to this address, please? Twenty-two Elm Street, in Cambridge. That's two, two. How much will it be, more or less? Okay, about thirty dollars. Can I pay with a card? And could you stop at an ATM on the way? Just one minute.",
        "Hi, it's Alex, your passenger. I can't see your car. I'm in front of the school, next to the bus stop. I'm wearing a green backpack and a gray hoodie. Your car is a blue Nissan, right? Okay, I'll wait here. Thanks a lot.",
        "Excuse me, I think this is the wrong way. Elm Street is in Cambridge, and the map says we're going to the airport. Could you check the address again? It's twenty-two Elm Street. Okay, no problem. Thank you for checking.",
      ]),
      wordBank: ["two-fifty", "fifteen", "thirteen", "twenty-two", "how much", "receipt", "on the way", "stop here"]
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Numbers the driver gets", title_pt: "Números que o motorista entende", cards: [
        "Street numbers are said in pairs or digits: 250 is “two-fifty,” and 1520 is “fifteen-twenty.” If it's not clear, say the digits: two, five, zero.",
        "Say the street name with its star syllable, then pause: “Two-fifty / FIFTH Avenue.” The pause helps the driver write it.",
        "Ask the price before you go: “How much will it be, more or less?” And say where to stop: “Could you stop here, please?”"
      ], cards_pt: [
        "Números de rua são ditos em pares ou dígitos: 250 é “two-fifty”, 1520 é “fifteen-twenty”. Se não ficar claro, diga os dígitos: two, five, zero.",
        "Diga o nome da rua com a sílaba-estrela e faça uma pausa: “Two-fifty / FIFTH Avenue.” A pausa ajuda o motorista a anotar.",
        "Pergunte o preço antes de ir: “How much will it be, more or less?” E diga onde parar: “Could you stop here, please?”"
      ], repeat: ["Two-fifty Fifth Avenue.", "That's two, five, zero.", "Could you stop here, please?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Hotel. This. (shows phone)", text: "Could you take me to this address, please?" },
        { cue: "Money?", text: "How much will it be, more or less?" },
        { cue: "Stop!", text: "Could you stop here, please?" },
        { cue: "Card OK?", text: "Can I pay with a card?" }
      ] },
      { type: "roleplay", who: "Taxi driver", who_pt: "Motorista de táxi", title: "In the taxi", title_pt: "No táxi", turns: [
        { ask: "Hi there. Where to?", ask_pt: "Oi. Para onde?", answer: pk("Two-fifty Fifth Avenue, please. The Park Hotel.", "Three-fifteen Lake Street, please. The convention center.", "Fifteen Ocean Drive, please. The Sunset Inn.", "Twenty-two Elm Street, in Cambridge, please.") },
        { ask: "Sorry, was that fifteen or fifty?", ask_pt: "Desculpe, era quinze ou cinquenta?", answer: pk("Two-fifty. Two, five, zero.", "Three-fifteen. Three, one, five.", "Fifteen. One, five.", "Twenty-two. Two, two.") },
        { ask: "Got it. Should be about twenty-five minutes with this traffic.", ask_pt: "Entendi. Deve dar uns vinte e cinco minutos com esse trânsito.", answer: "Okay. How much will it be, more or less?" },
        { ask: "Around forty, forty-five dollars.", ask_pt: "Uns quarenta, quarenta e cinco dólares.", answer: "Okay. Can I pay with a card?" },
        { ask: "Sure, no problem. Here we are!", ask_pt: "Claro, sem problema. Chegamos!", answer: "Could you stop here, please? Thank you." }
      ] },
      read("TR_DAY10", "Daily Read: numbers the driver gets", "Leitura do dia: números que o motorista entende"),
      hot("Hot Take: every number clear", "Improviso: cada número claro"),
      { type: "line" }
    ]
  },
  {
    day: 11, title: "Subway, Train, Bus", title_pt: "Metrô, trem, ônibus", focus: "melody", minutes: 17,
    summary: "Yes/no questions go up at the end. That's how people know you're asking.",
    summary_pt: "Perguntas de sim ou não sobem no final. É assim que sabem que você está perguntando.",
    prompt: {
      text: "Buy a ticket and check you're on the right train or bus.",
      text_pt: "Compre uma passagem e confira se está no trem ou ônibus certo.",
      starter: "Hi. One ticket to ___, please.",
      frame: ["The ticket", "The platform or stop", "Is this the right one?"],
      frame_pt: ["A passagem", "A plataforma ou parada", "É este mesmo?"],
      suggestions: ["At the ticket office", "On the platform, asking someone", "On the bus, asking the driver"],
      suggestions_pt: ["Na bilheteria", "Na plataforma, perguntando a alguém", "No ônibus, perguntando ao motorista"],
      byPack: pk([
        "Hi. One ticket to the airport, please. One way. How much is it? Which platform does it leave from? Platform two? Great. And how often do the trains run? Every fifteen minutes. Is the next one at ten thirty? Perfect. Thank you.",
        "Excuse me, is this the right train for the airport? It is? Great. Do I need to change trains? No? Okay. How many stops is it? Six stops. And is the airport the last stop? Perfect. Thank you so much.",
        "Hi. Does this bus go to the beach? It does? Great. Can I pay with a card, or do I need cash? Okay. Could you tell me when we get to the beach? I don't know the stop. Thank you, that's very kind.",
      ], [
        "Hi. One ticket to the convention center, please. Round trip. How much is it? Which platform does it leave from? Platform two? Great. Is it faster than a taxi at this time? Okay. And how often do the trains run? Thank you.",
        "Excuse me, is this the right train for the convention center? It is? Great. Do I need to change trains? At Central Station? Okay. How many stops is it after that? Two stops. Perfect. Thank you so much.",
        "Hi. Does this bus go to the business district? It does? Great. Can I pay with my phone? Okay. Could you tell me when we get to Lake Street? I have a meeting there. Thank you, that's very kind.",
      ], [
        "Hi. Two adult tickets and two child tickets to the zoo, please. Do kids under ten pay less? Great. Which platform does it leave from? Is there an elevator? We have a stroller. Okay. Thank you so much.",
        "Excuse me, is this the right train for the zoo? It is? Great. Do we need to change trains? No? Okay. How many stops is it? Five stops. Is there space for a stroller in this car? Perfect. Thank you.",
        "Hi. Does this bus go to the aquarium? It does? Great. Can I pay for four people with one card? Okay. Could you tell us when we get there? The kids are very excited. Thank you, that's very kind.",
      ], [
        "Hi. I'd like a monthly pass, please. I'm a student. Is there a student discount? Here's my student ID. Great. Does the pass work on buses too? Okay. And which line goes to Cambridge? The red line. Perfect. Thank you.",
        "Excuse me, is this the right train for Harvard Square? It is? Great. Do I need to change trains? No? Okay. How many stops is it? Four stops. Is this the red line? Perfect. Thank you so much.",
        "Hi. Does this bus go to Elm Street? It does? Great. Can I use my student pass? Okay. Could you tell me when we get to Elm Street? It's my first week here. Thank you, that's very kind.",
      ]),
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Up for yes/no, down for what", title_pt: "Sobe no sim/não, desce no “o quê”", cards: [
        "Questions with a yes/no answer go up at the end: “Is this the right train?” ↗ Your voice tells them you're asking.",
        "Questions with what, where, when or how go down at the end: “Which platform does it leave from?” ↘",
        "In Portuguese, a question can sound like a statement. In English, if your voice stays flat, people may not notice you asked."
      ], cards_pt: [
        "Perguntas com resposta sim ou não sobem no final: “Is this the right train?” ↗ Sua voz avisa que você está perguntando.",
        "Perguntas com what, where, when ou how descem no final: “Which platform does it leave from?” ↘",
        "Em português, uma pergunta pode soar como afirmação. Em inglês, se a voz fica reta, as pessoas podem não perceber que você perguntou."
      ], repeat: ["Is this the right train?", "Does this bus go downtown?", "Which platform does it leave from?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "This train airport.", text: "Is this the right train for the airport?" },
        { cue: "Ticket airport.", text: "One ticket to the airport, please." },
        { cue: "Change?", text: "Do I need to change trains?" },
        { cue: "Tell me stop?", text: "Could you tell me when we get there?" }
      ] },
      { type: "roleplay", who: "Station agent", who_pt: "Atendente da estação", title: "At the station", title_pt: "Na estação", turns: [
        { ask: "Hi, what can I get for you?", ask_pt: "Oi, o que vai ser?", answer: pk("One ticket to the airport, please.", "One round-trip ticket to the convention center, please.", "Two adult tickets and two child tickets to the zoo, please.", "A monthly student pass, please.") },
        { ask: "That's eleven fifty. Card or cash?", ask_pt: "São onze e cinquenta. Cartão ou dinheiro?", answer: "Card, please." },
        { ask: "Here you go. Anything else?", ask_pt: "Aqui está. Mais alguma coisa?", answer: "Yes. Which platform does it leave from?" },
        { ask: "Platform two, downstairs on your left.", ask_pt: "Plataforma dois, lá embaixo à sua esquerda.", answer: "Platform two. Do I need to change trains?" },
        { ask: "No, it's direct. About thirty minutes.", ask_pt: "Não, é direto. Uns trinta minutos.", answer: "Great. Thank you so much." }
      ] },
      hot("Hot Take: let your questions rise", "Improviso: faça suas perguntas subirem"),
      { type: "line" }
    ]
  },
  {
    day: 12, title: "Checkpoint: Lost in the City", title_pt: "Checkpoint: Perdido na cidade", focus: "boss", minutes: 18, boss: true,
    summary: "Three rounds. Follow the directions, then get yourself on the right train. Your second stamp.",
    summary_pt: "Três rodadas. Siga as direções e depois pegue o trem certo. Seu segundo carimbo.",
    prompt: { text: "Follow spoken directions, then ask for help and buy a ticket.", text_pt: "Siga direções faladas, depois peça ajuda e compre uma passagem.", frame: [], suggestions: [] },
    steps: [
      { type: "gym", twisters: true, title: "Round 1 · Speed warm-up", title_pt: "Rodada 1 · Aquecimento de velocidade" },
      { type: "roleplay", who: "A local", who_pt: "Um morador", title: "Round 2 · Follow the directions", title_pt: "Rodada 2 · Siga as direções", turns: [
        { ask: "The station? Sure. Go down this street to the corner.", ask_pt: "A estação? Claro. Desça esta rua até a esquina.", answer: "Down this street to the corner." },
        { ask: "Turn right, and walk three blocks.", ask_pt: "Vire à direita e ande três quarteirões.", answer: "Right, then three blocks." },
        { ask: "You'll see a big bank. The station is across from the bank.", ask_pt: "Você vai ver um banco grande. A estação fica em frente ao banco.", answer: "Across from the bank." },
        { ask: "Did you get that?", ask_pt: "Entendeu?", answer: "So, to the corner, right, three blocks, across from the bank. Is that right?" }
      ] },
      { type: "roleplay", final: true, who: "Station agent", who_pt: "Atendente da estação", title: "Round 3 · Get on the right train", title_pt: "Rodada 3 · Pegue o trem certo", turns: [
        { ask: "Next, please! Where are you headed?", ask_pt: "Próximo! Para onde você vai?", answer: pk("One ticket to the beach, please.", "One ticket to the convention center, please.", "Four tickets to the aquarium, please. Two adults and two kids.", "One ticket to Harvard Square, please.") },
        { ask: "One way or round trip?", ask_pt: "Só ida ou ida e volta?", answer: "Round trip, please." },
        { ask: "That's nine dollars. Anything else?", ask_pt: "São nove dólares. Mais alguma coisa?", answer: "Yes. Which platform does it leave from?" },
        { ask: "Platform four. The next train is at two fifteen.", ask_pt: "Plataforma quatro. O próximo trem é às duas e quinze.", answer: "Platform four, at two fifteen. Is it direct?" },
        { ask: "Yes, no transfers. Have a good one!", ask_pt: "Sim, sem baldeação. Tenha um bom dia!", answer: "Thank you. You too!" }
      ] },
      { type: "checkpoint", ear: "Ear review: my yes/no questions went up, and every request had please or could", ear_pt: "Revisão de ouvido: minhas perguntas de sim ou não subiram, e todo pedido teve please ou could" }
    ]
  },
  // ================= Week 3 · Eat, Shop, Enjoy =================
  {
    day: 13, title: "Café", title_pt: "Café", focus: "connected", minutes: 17,
    summary: "“D'you want ice with that?” Hear fast, connected English, and order in one sentence.",
    summary_pt: "“D'you want ice with that?” Entenda o inglês rápido e emendado, e peça numa frase só.",
    prompt: {
      text: "Order a drink and a snack, and answer the barista's questions.",
      text_pt: "Peça uma bebida e um lanche, e responda às perguntas do barista.",
      starter: "Hi! Could I get ___?",
      frame: ["My drink", "My snack", "Answers: size, here or to go"],
      frame_pt: ["Minha bebida", "Meu lanche", "Respostas: tamanho, aqui ou para levar"],
      suggestions: ["At a busy coffee shop", "They got your order wrong", "Ordering for a group"],
      suggestions_pt: ["Num café movimentado", "Erraram o seu pedido", "Pedindo para um grupo"],
      byPack: pk([
        "Hi! Could I get a large iced latte, with oat milk, please? And one of those blueberry muffins. To go, please. No, that's all, thanks. Can I pay with a card? Oh, and could I get a little more ice? It's so hot today. Thank you. Have a good one!",
        "Hi, excuse me. I think this isn't my order. I asked for an iced latte with oat milk, and this one is hot. Could you make it again, please? No problem, I can wait. Thank you so much. Oh, and it was a large, not a medium.",
        "Hi! Could I get two cappuccinos and one hot chocolate, please? All medium. For here. And three croissants. Do you have any with chocolate? Great, then two plain and one chocolate. Can I pay for everything together? Thank you!",
      ], [
        "Hi! Could I get a large black coffee to go, please? And a breakfast sandwich, the one with egg and cheese. That's all, thanks. Can I pay with my phone? And could I get a receipt, please? It's for work. Thank you. Have a good one!",
        "Hi, excuse me. I think this isn't my order. I asked for a black coffee, and this one has milk. Could you make it again, please? I'm in a bit of a hurry, I have a meeting in ten minutes. Thank you so much. I appreciate it.",
        "Hi! I'd like to order for my team. Could I get four coffees, two lattes, and two black? All large, to go. And six muffins, any flavor. Could you put it all in a box? And one receipt for everything, please. Thank you!",
      ], [
        "Hi! Could I get a medium latte for me, and two small hot chocolates for the kids, please? Not too hot, if possible. And three cookies. For here. Do you have high chairs? Great. Can I pay with a card? Thank you so much!",
        "Hi, excuse me. I think this isn't our order. I asked for two hot chocolates without cream, and these have cream. My son doesn't like it. Could you make one again, please? Just one is fine. Thank you so much.",
        "Hi! Could I get two lattes, one tea, and two orange juices, please? For here. And four croissants. Do you have anything without sugar for my father? A muffin? Great, one of those too. Can I pay for everything together? Thank you!",
      ], [
        "Hi! Could I get a small iced coffee, please? And one of those bagels, with cream cheese. To go, please. No, that's all, thanks. Is there a student discount? Here's my student ID. Great. Do you have Wi-Fi here? Thank you!",
        "Hi, excuse me. I think this isn't my order. I asked for an iced coffee, and this one is hot. Could you make it again, please? No problem, I can wait. Thank you so much. Oh, and it was a small, not a medium.",
        "Hi! Could I get three iced coffees and two teas, please? We're a study group. All small. To go. And five bagels. Can we pay separately? Okay, I'll pay for everything, and they'll pay me back. Thank you!",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Fast English, decoded", title_pt: "Inglês rápido, decifrado", cards: [
        "Real people don't say “Do you want…?” They say “D'you want…?” or “Wanna…?” “For here or to go?” becomes one long word: “forhereortogo?”",
        "You don't need to speak like that. You only need to recognize it. Listen for the key words: size, here or to go, anything else.",
        "When you order, say it all in one sentence: “Could I get a large latte to go, please?” One breath, no stops."
      ], cards_pt: [
        "As pessoas não dizem “Do you want…”. Dizem “D'you want…” ou “Wanna…”. “For here or to go?” vira uma palavra comprida: “forhereortogo?”",
        "Você não precisa falar assim. Só precisa reconhecer. Preste atenção nas palavras-chave: tamanho, aqui ou para levar, mais alguma coisa.",
        "Na hora de pedir, diga tudo numa frase só: “Could I get a large latte to go, please?” Um fôlego, sem paradas."
      ], repeat: ["For here or to go?", "D'you want ice with that?", "Could I get a large latte to go, please?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Latte. Big. Take away.", text: "Could I get a large latte to go, please?" },
        { cue: "What? Again?", text: "Sorry, for here or to go?" },
        { cue: "Only this.", text: "No, that's all, thanks." },
        { cue: "Not mine!", text: "Excuse me, I think this isn't my order." }
      ] },
      { type: "roleplay", who: "Barista", who_pt: "Barista", title: "At the counter", title_pt: "No balcão", turns: [
        { ask: "Hi! What can I get started for you?", ask_pt: "Oi! O que vou preparar para você?", answer: pk("Could I get a large iced latte, please?", "Could I get a large black coffee, please?", "Could I get a medium latte and two small hot chocolates, please?", "Could I get a small iced coffee, please?") },
        { ask: "Sure. D'you want oat milk or regular?", ask_pt: "Claro. Quer leite de aveia ou normal?", answer: "Oat milk, please." },
        { ask: "For here or to go?", ask_pt: "Para tomar aqui ou para levar?", answer: pk("To go, please.", "To go, please.", "For here, please.", "To go, please.") },
        { ask: "Anything else for you today?", ask_pt: "Mais alguma coisa hoje?", answer: "Yes, one blueberry muffin, please." },
        { ask: "Can I get a name for the order?", ask_pt: "Qual nome eu coloco no pedido?", answer: "Alex. A, L, E, X." }
      ] },
      read("TR_DAY13", "Daily Read: one breath, one order", "Leitura do dia: um fôlego, um pedido"),
      hot("Hot Take: order in one sentence", "Improviso: peça numa frase só"),
      { type: "line" }
    ]
  },
  {
    day: 14, title: "Restaurant", title_pt: "Restaurante", focus: "clarity", minutes: 17,
    summary: "Allergies and diets: say them early, say them clearly. It's your health.",
    summary_pt: "Alergias e dietas: diga logo e com clareza. É a sua saúde.",
    prompt: {
      text: "Order dinner for two. One of you has an allergy: say it before you order.",
      text_pt: "Peça o jantar para duas pessoas. Uma tem alergia: diga isso antes de pedir.",
      starter: "Hi. Before we order, ___.",
      frame: ["The allergy, first", "A question about a dish", "Our order"],
      frame_pt: ["A alergia, primeiro", "Uma pergunta sobre um prato", "Nosso pedido"],
      suggestions: ["At dinner with a friend", "A vegetarian at the table", "The dish arrives with the wrong thing"],
      suggestions_pt: ["No jantar com um amigo", "Um vegetariano na mesa", "O prato chega com algo errado"],
      byPack: pk([
        "Hi. Before we order, I'm allergic to nuts. Is the chicken salad okay? It has no nuts? Great. Then I'll have the chicken salad, and my friend will have the steak, medium, please. And could we get some water for the table? Thank you.",
        "Hi. My friend is vegetarian. Which dishes have no meat or fish? The pasta and the risotto? What's in the risotto? Mushrooms and cheese. Perfect. She'll have the risotto, and I'll have the fish of the day. Thank you.",
        "Excuse me. I told the waiter I'm allergic to nuts, but there are nuts on this salad. I can't eat it. Could you make a new one, without nuts, please? And could you tell the kitchen? Thank you for understanding.",
      ], [
        "Hi. Before we order, my client is allergic to shellfish. Is the fish of the day okay? It's cooked separately? Great. Then she'll have the fish, and I'll have the steak, medium, please. And could we see the wine list? Thank you.",
        "Hi. My colleague is vegetarian. Which dishes have no meat or fish? The pasta and the risotto? What's in the risotto? Mushrooms and cheese. Perfect. He'll have the risotto, and I'll have the chicken. And we're a bit short on time. Thank you.",
        "Excuse me. I told the waiter my client is allergic to shellfish, but there's shrimp in this sauce. She can't eat it. Could you make a new one, without shrimp, please? And could you tell the kitchen? Thank you for understanding.",
      ], [
        "Hi. Before we order, my son is allergic to nuts. Is the kids' pasta okay? It has no nuts? Great. Then two kids' pastas, and for us, the chicken and the steak, medium. Could we get some crayons for the kids? Thank you.",
        "Hi. My mother is vegetarian. Which dishes have no meat or fish? The pasta and the risotto? What's in the risotto? Mushrooms and cheese. Perfect. She'll have the risotto. And do you have a kids' menu? Thank you.",
        "Excuse me. I told the waiter my son is allergic to nuts, but there are nuts on his dessert. He can't eat it. Could you bring a new one, without nuts, please? And could you tell the kitchen? Thank you for understanding.",
      ], [
        "Hi. Before we order, I'm allergic to nuts. Is the chicken burger okay? It has no nuts? Great. Then I'll have the chicken burger, and my friend will have the veggie burger. Is the lunch special still on? Great. Thank you.",
        "Hi. My classmate is vegetarian. Which dishes have no meat or fish? The pasta and the veggie burger? What's in the veggie burger? Beans and corn. Perfect. She'll have that, and I'll have the pasta. Thank you.",
        "Excuse me. I told the waiter I'm allergic to nuts, but there are nuts on this burger. I can't eat it. Could you make a new one, without nuts, please? And could you tell the kitchen? Thank you for understanding.",
      ]),
      wordBank: ["allergic", "nuts", "shellfish", "vegetarian", "gluten", "dairy", "medium", "well done"]
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Say it early, say it clearly", title_pt: "Diga logo e com clareza", cards: [
        "An allergy goes first, before you order: “Before we order, I'm allergic to nuts.” Then ask: “Is this dish okay?”",
        "Make the key word strong: I'm al-LER-gic to NUTS. If the waiter repeats it back, you know it arrived.",
        "Diets work the same way: “I'm vegetarian.” “I don't eat pork.” “Does this have dairy?” Short and clear, never embarrassed."
      ], cards_pt: [
        "A alergia vem primeiro, antes de pedir: “Before we order, I'm allergic to nuts.” Depois pergunte: “Is this dish okay?”",
        "Deixe a palavra-chave forte: I'm al-LER-gic to NUTS. Se o garçom repetir, você sabe que ele entendeu.",
        "Dietas funcionam do mesmo jeito: “I'm vegetarian.” “I don't eat pork.” “Does this have dairy?” Curto e claro, sem vergonha."
      ], repeat: ["I'm allergic to nuts.", "Is this dish okay?", "Does this have any dairy?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "No nuts for me.", text: "Before we order, I'm allergic to nuts." },
        { cue: "This, nuts?", text: "Does this dish have any nuts?" },
        { cue: "I want this.", text: "I'll have the chicken salad, please." },
        { cue: "No meat, she.", text: "My friend is vegetarian." }
      ] },
      { type: "roleplay", who: "Waiter", who_pt: "Garçom", title: "Ordering dinner", title_pt: "Pedindo o jantar", turns: [
        { ask: "Hi, folks! Are you ready to order?", ask_pt: "Oi, pessoal! Prontos para pedir?", answer: pk("Yes. Before we order, I'm allergic to nuts.", "Yes. Before we order, my client is allergic to shellfish.", "Yes. Before we order, my son is allergic to nuts.", "Yes. Before we order, I'm allergic to nuts.") },
        { ask: "Thanks for letting me know. I'll tell the kitchen.", ask_pt: "Obrigado por avisar. Vou avisar a cozinha.", answer: "Thank you. Is the chicken salad okay?" },
        { ask: "Yes, the chicken salad is nut-free. What can I get you?", ask_pt: "Sim, a salada de frango não tem castanhas. O que vai ser?", answer: "I'll have the chicken salad, please." },
        { ask: "And for you?", ask_pt: "E para você?", answer: "The steak, medium, please." },
        { ask: "Great choice. Anything to drink?", ask_pt: "Ótima escolha. Algo para beber?", answer: "Just water for the table, please." }
      ] },
      hot("Hot Take: allergy first, then order", "Improviso: alergia primeiro, depois o pedido"),
      { type: "line" }
    ]
  },
  {
    day: 15, title: "The Check", title_pt: "A conta", focus: "money", minutes: 17,
    summary: "Tips, splitting, and a mistake on the check. Numbers and money, out loud.",
    summary_pt: "Gorjeta, dividir a conta e um erro na conta. Números e dinheiro, em voz alta.",
    prompt: {
      text: "Ask for the check, split it, and question one item that's wrong.",
      text_pt: "Peça a conta, divida e questione um item que está errado.",
      starter: "Excuse me, could we get the check, please?",
      frame: ["Ask for the check", "The mistake", "How we pay"],
      frame_pt: ["Pedir a conta", "O erro", "Como vamos pagar"],
      suggestions: ["At the end of dinner", "You were charged twice", "Asking about the tip"],
      suggestions_pt: ["No fim do jantar", "Cobraram duas vezes", "Perguntando sobre a gorjeta"],
      byPack: pk([
        "Excuse me, could we get the check, please? Thanks. Hmm, I think there's a mistake. We had two pastas and one salad, but there are three pastas here. So the total should be fifty-four dollars, not seventy-two. Could you check it, please? And could we split it in two?",
        "Excuse me, sorry. I think you charged my card twice. Here, on my phone: two payments of sixty-two dollars, at nine fifteen. Could you check it, please? Could you cancel one of them? Thank you. Can I get a receipt for that?",
        "Excuse me, a quick question. Is the tip included in the check? It's not? Okay. What's normal here, eighteen percent? Thank you. Then I'll add twenty percent. The service was great. Can I pay it all with a card?",
      ], [
        "Excuse me, could we get the check, please? Thanks. Hmm, I think there's a mistake. We had three main courses, but there are four here. So the total should be one-twenty, not one-sixty. Could you check it, please? And one check, with a receipt for my company.",
        "Excuse me, sorry. I think you charged my company card twice. Here, on my phone: two payments of one hundred and twenty dollars. Could you check it, please? Could you cancel one of them? And I need an itemized receipt. Thank you.",
        "Excuse me, a quick question. Is the tip included in the check? It's not? Okay. What's normal here, eighteen percent? Thank you. Then I'll add twenty percent. Could you write the tip on the receipt? It's for my expense report.",
      ], [
        "Excuse me, could we get the check, please? Thanks. Hmm, I think there's a mistake. We had two kids' meals and two main courses, but there are three main courses here. So the total should be sixty-eight, not ninety. Could you check it, please?",
        "Excuse me, sorry. I think you charged my card twice. Here, on my phone: two payments of sixty-eight dollars. Could you check it, please? Could you cancel one of them? Thank you so much. The kids loved the food, by the way.",
        "Excuse me, a quick question. Is the tip included in the check? It says “gratuity” here. Is that the tip? It is? Okay, eighteen percent for groups of four. Thank you. Then that's fine. Can I pay with a card?",
      ], [
        "Excuse me, could we get the check, please? Thanks. Hmm, I think there's a mistake. We had three burgers and two sodas, but there are three sodas here. So the total should be forty-five, not forty-eight. Could you check it, please? And could we split it in three?",
        "Excuse me, sorry. I think you charged my card twice. Here, on my phone: two payments of fifteen dollars. Could you check it, please? Could you cancel one of them? I'm a student, so every dollar counts. Thank you so much.",
        "Excuse me, a quick question. Is the tip included in the check? It's not? Okay. What's normal here, fifteen or eighteen percent? Thank you. We'll leave eighteen percent. Can each of us pay with our own card?",
      ]),
      wordBank: ["check", "split", "tip", "included", "total", "charged twice", "receipt", "eighteen percent"]
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Money, out loud", title_pt: "Dinheiro, em voz alta", cards: [
        "Prices: $54 is “fifty-four dollars.” $12.50 is “twelve fifty.” You can skip “dollars and cents”: people do.",
        "In the US, the tip is usually not on the check: 18 to 20% is normal. If you see “gratuity” or “service charge,” it's already there.",
        "A mistake? Be precise and calm: what's wrong + what it should be. “There are three pastas here, but we had two.”"
      ], cards_pt: [
        "Preços: US$ 54 é “fifty-four dollars”. US$ 12,50 é “twelve fifty”. Pode pular “dollars and cents”: as pessoas pulam.",
        "Nos EUA, a gorjeta geralmente não está na conta: 18 a 20% é o normal. Se vir “gratuity” ou “service charge”, ela já está incluída.",
        "Um erro? Seja preciso e calmo: o que está errado + como deveria ser. “There are three pastas here, but we had two.”"
      ], repeat: ["Could we get the check, please?", "There are three pastas here, but we had two.", "Is the tip included?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "(writing in the air)", text: "Could we get the check, please?" },
        { cue: "Wrong!", text: "I think there's a mistake on the check." },
        { cue: "Half, half.", text: "Could we split it in two, please?" },
        { cue: "Tip, yes or no?", text: "Is the tip included?" }
      ] },
      { type: "roleplay", who: "Waiter", who_pt: "Garçom", title: "Paying the check", title_pt: "Pagando a conta", turns: [
        { ask: "Here's your check. No rush.", ask_pt: "Aqui está a conta. Sem pressa.", answer: "Thank you. Hmm, I think there's a mistake." },
        { ask: "Oh, I'm sorry. What's wrong?", ask_pt: "Ah, desculpe. O que está errado?", answer: "We had two pastas, but there are three here." },
        { ask: "You're right, my apologies. The new total is fifty-four dollars.", ask_pt: "Você tem razão, desculpe. O novo total é cinquenta e quatro dólares.", answer: "Fifty-four. Thank you. Is the tip included?" },
        { ask: "No, it's not included.", ask_pt: "Não, não está incluída.", answer: "Okay. Could we split it in two, please?" },
        { ask: "Sure. Two cards, twenty-seven each?", ask_pt: "Claro. Dois cartões, vinte e sete cada?", answer: "Yes, perfect. Thank you." }
      ] },
      read("TR_DAY15", "Daily Read: every price clear", "Leitura do dia: cada preço claro"),
      hot("Hot Take: the check, fixed politely", "Improviso: a conta, corrigida com educação"),
      { type: "line" }
    ]
  },
  {
    day: 16, title: "Shopping", title_pt: "Compras", focus: "shopping", minutes: 17,
    summary: "Sizes, colors, trying on, returns. Shop without pointing.",
    summary_pt: "Tamanhos, cores, provador e devoluções. Compre sem precisar apontar.",
    prompt: {
      text: "Find your size, try something on, and ask about returns.",
      text_pt: "Encontre seu tamanho, experimente algo e pergunte sobre devoluções.",
      starter: "Excuse me, do you have this in ___?",
      frame: ["What I'm looking for", "Size and color", "Paying or returning"],
      frame_pt: ["O que estou procurando", "Tamanho e cor", "Pagar ou devolver"],
      suggestions: ["In a clothing store", "Returning something that doesn't fit", "Buying a gift"],
      suggestions_pt: ["Numa loja de roupas", "Devolvendo algo que não serviu", "Comprando um presente"],
      byPack: pk([
        "Excuse me, do you have this jacket in a medium? And in blue? Great. Can I try it on? Where are the fitting rooms? Thank you. Hmm, it's a little big. Do you have a small? Perfect. Can I return it if it doesn't fit later? Okay, I'll take it.",
        "Hi. I'd like to return this, please. I bought it yesterday, but it doesn't fit. Here's the receipt. Can I get my money back on my card? Or can I exchange it for a larger size? Okay, a large, then. Thank you so much.",
        "Hi. I'm looking for a gift for my sister. She loves scarves. Do you have something in red or green? How much is this one? Thirty-five. Could you gift-wrap it, please? And can she exchange it in Brazil? No? Okay, no problem. Thank you.",
      ], [
        "Excuse me, do you have this shirt in a medium? In white or light blue? Great. Can I try it on? I need it for a meeting tomorrow. Thank you. Hmm, the sleeves are a little long. Do you have a slim fit? Perfect. I'll take two.",
        "Hi. I'd like to return this, please. I bought it yesterday, but it doesn't fit. Here's the receipt. Can I exchange it for a larger size? I need it for a dinner tonight. Okay, a large, then. Thank you so much.",
        "Hi. I'm looking for a gift for a client. Something typical from the city. Do you have anything nice, around fifty dollars? This one? Could you gift-wrap it, please? And could I get a receipt for my company? Thank you.",
      ], [
        "Excuse me, do you have these sneakers for kids? In size twelve? And in blue? Great. Can my son try them on? Thank you. Hmm, they're a little small. Do you have a size thirteen? Perfect. Do you have a family discount? Okay, we'll take them.",
        "Hi. I'd like to return this, please. I bought it yesterday for my daughter, but it doesn't fit. Here's the receipt. Can I exchange it for a larger size? She's growing so fast! Okay, a size eight, then. Thank you so much.",
        "Hi. I'm looking for a gift for my parents. They're coming with us. Do you have something for the house? Maybe a mug or a picture? How much is this one? Twenty. Could you gift-wrap it, please? Thank you.",
      ], [
        "Excuse me, do you have this sweater in a medium? And in gray? Great. Can I try it on? Where are the fitting rooms? Thank you. Hmm, it's a little big. Do you have a small? Perfect. Is there a student discount? Okay, I'll take it.",
        "Hi. I'd like to return this, please. I bought it last week, but it doesn't fit. Here's the receipt. Can I get my money back on my card? I'm a student, and I need the money. Okay, thank you so much.",
        "Hi. I'm looking for a gift for my host family. Something nice, but not too expensive. Do you have anything around twenty dollars? This candle? Could you gift-wrap it, please? They've been so kind to me. Thank you.",
      ]),
      wordBank: ["small", "medium", "large", "try it on", "fitting room", "return", "exchange", "receipt"]
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Shop without pointing", title_pt: "Compre sem apontar", cards: [
        "One pattern does most of the work: “Do you have this in…?” + a size (a medium, a size ten) or a color (in blue).",
        "Trying on: “Can I try it on?” Returning: “I'd like to return this.” Swapping: “Can I exchange it for a large?”",
        "Sizes are different in the US. If you're not sure, ask: “What size is this in Brazil?” or simply “Could you help me find my size?”"
      ], cards_pt: [
        "Um modelo resolve quase tudo: “Do you have this in…?” + um tamanho (a medium, a size ten) ou uma cor (in blue).",
        "Experimentar: “Can I try it on?” Devolver: “I'd like to return this.” Trocar: “Can I exchange it for a large?”",
        "Os tamanhos são diferentes nos EUA. Se não tiver certeza, pergunte: “What size is this in Brazil?” ou simplesmente “Could you help me find my size?”"
      ], repeat: ["Do you have this in a medium?", "Can I try it on?", "I'd like to return this, please."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "This, M?", text: "Do you have this in a medium?" },
        { cue: "Test?", text: "Can I try it on?" },
        { cue: "Give back.", text: "I'd like to return this, please." },
        { cue: "Only looking.", text: "I'm just looking, thanks." }
      ] },
      { type: "roleplay", who: "Store clerk", who_pt: "Vendedora", title: "In the store", title_pt: "Na loja", turns: [
        { ask: "Hi there! Are you finding everything okay?", ask_pt: "Oi! Está encontrando tudo?", answer: "Yes, thanks. Do you have this in a medium?" },
        { ask: "Let me check. Yes, we have it in medium, in black and in blue.", ask_pt: "Deixa eu ver. Sim, temos no médio, em preto e em azul.", answer: "Blue, please. Can I try it on?" },
        { ask: "Of course. The fitting rooms are in the back, on the left.", ask_pt: "Claro. Os provadores ficam no fundo, à esquerda.", answer: "Great, thank you." },
        { ask: "How did it fit?", ask_pt: "Como ficou?", answer: "It's perfect. I'll take it." },
        { ask: "Great! Would you like a bag?", ask_pt: "Ótimo! Quer uma sacola?", answer: "Yes, please. Can I return it if I change my mind?" }
      ] },
      hot("Hot Take: size, color, return", "Improviso: tamanho, cor, devolução"),
      { type: "line" }
    ]
  },
  {
    day: 17, title: "Tours and Tickets", title_pt: "Passeios e ingressos", focus: "interest", minutes: 17,
    summary: "Ask for recommendations, and let your voice show you're interested.",
    summary_pt: "Peça recomendações e deixe a voz mostrar que você está interessado.",
    prompt: {
      text: "Buy tickets for a tour, and ask the guide two questions.",
      text_pt: "Compre ingressos para um passeio e faça duas perguntas ao guia.",
      starter: "Hi! Two tickets for ___, please.",
      frame: ["The tickets", "Question 1", "Question 2"],
      frame_pt: ["Os ingressos", "Pergunta 1", "Pergunta 2"],
      suggestions: ["At the ticket office", "Chatting with the guide", "Asking a local for tips"],
      suggestions_pt: ["Na bilheteria", "Conversando com o guia", "Pedindo dicas a um morador"],
      byPack: pk([
        "Hi! Two tickets for the boat tour at three, please. How long is it? Two hours? Great. Do we see the Statue of Liberty? Wow, really? That's amazing. Is there a discount if we buy online? Okay, no problem. And what do you recommend for dinner near the port?",
        "Excuse me, that was so interesting! Can I ask you a question? How old is this building? Really? Wow. And is it true that the famous writer lived here? That's amazing. What else do you recommend we see in the city? Thank you so much.",
        "Hi, excuse me. We're only here for one day. What do you recommend? The park, or the museum? Oh, really? Why? That sounds great. And is there a good place for lunch near there? Something typical? Perfect. Thank you!",
      ], [
        "Hi! One ticket for the architecture tour at five, please. I only have a few hours after my meeting. How long is it? Ninety minutes? Perfect. Does it start here? Great. And what do you recommend for a business dinner near the river?",
        "Excuse me, that was really interesting! Can I ask you a question? Which company built this tower? Really? Wow. And how many people work here? That's amazing. I'm in the industry, so this is fascinating. Thank you so much.",
        "Hi, excuse me. I have one free evening in the city. What do you recommend? A show, or a jazz club? Oh, really? Why? That sounds great. Do I need to buy tickets in advance? Perfect. Thank you!",
      ], [
        "Hi! Two adult tickets and two child tickets for the boat tour at three, please. Is there a family ticket? Great. How long is it? Two hours? Are there life jackets for kids? Perfect. And can we bring snacks on the boat? Thank you!",
        "Excuse me, the kids loved that! Can we ask you a question? Is it true that dinosaurs lived here? Really? Wow. My son wants to know how big they were. That's amazing. What else do you recommend for kids in the city? Thank you so much.",
        "Hi, excuse me. We're here with our kids, for one day. What do you recommend? The zoo, or the science museum? Oh, really? Why? That sounds great. Is there a place for lunch near there, with a kids' menu? Perfect. Thank you!",
      ], [
        "Hi! One student ticket for the walking tour at three, please. Here's my student ID. How long is it? Two hours? Great. Is the tour free for students on Sundays? Oh, really? That's good to know. And what do you recommend for young people at night?",
        "Excuse me, that was so interesting! Can I ask you a question? When was the university founded? Really? Wow. And is it true that eight presidents studied here? That's amazing. What else do you recommend I see this weekend? Thank you so much.",
        "Hi, excuse me. I'm new in the city, and I want to meet people. What do you recommend? A club, or a volunteer group? Oh, really? Why? That sounds great. Is it free for students? Perfect. Thank you!",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Sound interested", title_pt: "Soe interessado", cards: [
        "“What do you recommend?” is the best question a traveler can ask. Locals love to answer it.",
        "Show interest with your voice: “Really?” goes up. “Wow, that's amazing!” starts high and comes down, with a big star on AMAZING.",
        "A flat “ok, thanks” can sound bored, even when you're not. Let your voice move."
      ], cards_pt: [
        "“What do you recommend?” é a melhor pergunta que um viajante pode fazer. Os moradores adoram responder.",
        "Mostre interesse com a voz: “Really?” sobe. “Wow, that's amazing!” começa alto e desce, com uma estrela grande em AMAZING.",
        "Um “ok, thanks” reto pode soar entediado, mesmo quando você não está. Deixe a voz se mexer."
      ], repeat: ["What do you recommend?", "Really? Wow, that's amazing!", "That sounds great!"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "What's good?", text: "What do you recommend?" },
        { cue: "Ok. (flat)", text: "Really? That sounds great!" },
        { cue: "Tour, two.", text: "Two tickets for the boat tour, please." },
        { cue: "Time?", text: "How long is the tour?" }
      ] },
      { type: "roleplay", who: "Tour guide", who_pt: "Guia turístico", title: "On the tour", title_pt: "No passeio", turns: [
        { ask: "Hi, everyone! Welcome aboard. Is this your first time in the city?", ask_pt: "Oi, pessoal! Bem-vindos a bordo. É a primeira vez de vocês na cidade?", answer: "Yes, it's my first time!" },
        { ask: "Awesome! On your left, you can see the oldest bridge in the city. It's almost two hundred years old.", ask_pt: "Que legal! À esquerda, vocês podem ver a ponte mais antiga da cidade. Tem quase duzentos anos.", answer: "Really? Wow, that's amazing!" },
        { ask: "Any questions so far?", ask_pt: "Alguma pergunta até agora?", answer: "Yes. Can we walk across the bridge?" },
        { ask: "Absolutely! It's beautiful at sunset.", ask_pt: "Com certeza! Fica lindo no pôr do sol.", answer: "That sounds great. What else do you recommend?" },
        { ask: "Try the food market by the river. It's my favorite place.", ask_pt: "Experimente o mercado de comida perto do rio. É o meu lugar favorito.", answer: "The food market. Thank you so much!" }
      ] },
      hot("Hot Take: ask, and sound interested", "Improviso: pergunte e soe interessado"),
      { type: "line" }
    ]
  },
  {
    day: 18, title: "Checkpoint: Dinner Rush", title_pt: "Checkpoint: Jantar corrido", focus: "boss", minutes: 18, boss: true,
    summary: "A fast waiter, a table to order for, and a wrong check. Your third stamp.",
    summary_pt: "Um garçom apressado, uma mesa para pedir e uma conta errada. Seu terceiro carimbo.",
    prompt: { text: "Order for the table with a fast waiter, then fix a wrong check.", text_pt: "Peça para a mesa com um garçom apressado e depois corrija uma conta errada.", frame: [], suggestions: [] },
    steps: [
      { type: "gym", twisters: true, title: "Round 1 · Speed warm-up", title_pt: "Rodada 1 · Aquecimento de velocidade" },
      { type: "roleplay", who: "Fast waiter", who_pt: "Garçom apressado", title: "Round 2 · Order for the table", title_pt: "Rodada 2 · Peça para a mesa", turns: [
        { ask: "Hi guys, I'm Jake, I'll be taking care of you tonight. D'you wanna start with some drinks?", ask_pt: "Oi, pessoal, sou o Jake, vou atender vocês hoje. Querem começar com bebidas?", answer: "Yes, two waters, please. And before we order, I'm allergic to nuts." },
        { ask: "Got it, no nuts. I'll let the kitchen know. Ready to order, or d'you need a minute?", ask_pt: "Entendi, sem castanhas. Vou avisar a cozinha. Prontos ou precisam de um minuto?", answer: "We're ready. Is the chicken salad nut-free?" },
        { ask: "Yep, totally nut-free. So what'll it be?", ask_pt: "Sim, totalmente sem castanhas. Então, o que vai ser?", answer: "The chicken salad for me, and the steak for my friend." },
        { ask: "How d'you want the steak cooked?", ask_pt: "Como quer o ponto da carne?", answer: "Medium, please." },
        { ask: "Awesome. Anything else for now?", ask_pt: "Ótimo. Mais alguma coisa por enquanto?", answer: "No, that's all for now. Thanks." }
      ] },
      { type: "roleplay", final: true, who: "Fast waiter", who_pt: "Garçom apressado", title: "Round 3 · The wrong check", title_pt: "Rodada 3 · A conta errada", turns: [
        { ask: "Here's your check, guys. Whenever you're ready.", ask_pt: "Aqui está a conta, pessoal. Quando quiserem.", answer: "Thanks. I think there's a mistake." },
        { ask: "Oh no. What's the problem?", ask_pt: "Ah, não. Qual é o problema?", answer: "There's a dessert here for twelve dollars, but we didn't have dessert." },
        { ask: "You're totally right, sorry about that. I'll take it off.", ask_pt: "Você tem toda razão, desculpe. Vou tirar.", answer: "Thank you. Is the tip included?" },
        { ask: "No, it's not. So that's sixty-two even.", ask_pt: "Não, não está. Então são sessenta e dois exatos.", answer: "Sixty-two. Could we split it in two, please?" },
        { ask: "No problem. Thirty-one each. Thanks so much, guys!", ask_pt: "Sem problema. Trinta e um cada. Muito obrigado, pessoal!", answer: "Thank you! Dinner was great." }
      ] },
      { type: "checkpoint", ear: "Ear review: I said the allergy before ordering, and named the wrong item with its price", ear_pt: "Revisão de ouvido: falei da alergia antes de pedir e citei o item errado com o preço" }
    ]
  },
  // ================= Week 4 · Handle Anything =================
  {
    day: 19, title: "Small Talk", title_pt: "Bate-papo", focus: "smalltalk", minutes: 17,
    summary: "Start a short conversation, and keep it going: answer, then ask one back.",
    summary_pt: "Comece uma conversa curta e mantenha: responda e devolva uma pergunta.",
    prompt: {
      text: "Chat with someone you just met: answer their questions, and ask one back.",
      text_pt: "Converse com alguém que você acabou de conhecer: responda às perguntas e devolva uma.",
      starter: "Hi! So, what brings you here?",
      frame: ["Start", "Answer and add one detail", "Ask one back"],
      frame_pt: ["Começar", "Responder com um detalhe", "Devolver uma pergunta"],
      suggestions: ["At a bar or on a tour", "Someone asks where you're from", "Ending the chat politely"],
      suggestions_pt: ["Num bar ou num passeio", "Alguém pergunta de onde você é", "Encerrando a conversa com educação"],
      byPack: pk([
        "Hi! Great view, right? So, what brings you here? On vacation too? Nice! I'm here for ten days, from Brazil. It's my first time in New York. What about you? Where are you from? Oh, Canada! I've always wanted to go there. What do you recommend?",
        "Oh, I'm from Brazil, from São Paulo. It's a huge city, a little like New York, but with more traffic! Have you ever been to Brazil? No? You should go. The food is amazing, and the beaches too. What about you? Is this your first time here?",
        "Well, it was really nice talking to you. I have to go now, my tour starts in ten minutes. Enjoy the rest of your trip! Maybe I'll see you around. Bye!",
      ], [
        "Hi! Great conference, right? So, what brings you here? Are you presenting? Nice! I'm here with my company, from Brazil. We work in technology. What about you? What do you do? Oh, really? That's interesting. How long have you been doing that?",
        "Oh, I'm from Brazil, from São Paulo. It's a huge business city, a little like Chicago, but with more traffic! Have you ever been to Brazil? No? You should go. What about you? Do you travel a lot for work?",
        "Well, it was really nice talking to you. I have a meeting in ten minutes. Do you have a card? Here's mine. Let's stay in touch. Enjoy the rest of the conference! Bye!",
      ], [
        "Hi! Your kids are having so much fun, right? So, what brings you here? On vacation too? Nice! We're here for ten days, from Brazil. It's the kids' first time in the US. What about you? How old are your kids? Oh, the same age as mine!",
        "Oh, we're from Brazil, from São Paulo. It's a huge city, with lots of traffic, but we love it. Have you ever been to Brazil? No? You should go, the kids would love the beaches. What about you? Where are you from?",
        "Well, it was really nice talking to you. We have to go now, it's almost dinner time, and the kids are hungry. Enjoy the rest of your vacation! Maybe we'll see you at the pool tomorrow. Bye!",
      ], [
        "Hi! Is this seat free? Thanks. So, what brings you here? Are you a student too? Nice! I'm here for three months, from Brazil. I'm studying English. What about you? What are you studying? Oh, really? That's interesting. Do you like it here?",
        "Oh, I'm from Brazil, from São Paulo. It's a huge city, very busy, but the food is amazing. Have you ever been to Brazil? No? You should go. What about you? Where are you from? Oh, Japan! I love Japanese food.",
        "Well, it was really nice talking to you. I have class in ten minutes. Do you want to study together sometime? Here's my number. Let's grab a coffee this week! Bye!",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Answer, add, ask back", title_pt: "Responda, acrescente, devolva", cards: [
        "Small talk is a game of ping-pong. If you only answer, the ball stops. Answer, add one detail, then ask one back.",
        "“Where are you from?” “From Brazil, from São Paulo. It's a huge city. What about you?” That's all it takes.",
        "“What about you?” and “How about you?” are your best friends: they pass the ball back with zero effort."
      ], cards_pt: [
        "Bate-papo é um jogo de pingue-pongue. Se você só responde, a bola para. Responda, acrescente um detalhe e devolva uma pergunta.",
        "“Where are you from?” “From Brazil, from São Paulo. It's a huge city. What about you?” É só isso.",
        "“What about you?” e “How about you?” são seus melhores amigos: devolvem a bola sem esforço nenhum."
      ], repeat: ["So, what brings you here?", "I'm from Brazil. What about you?", "It was really nice talking to you."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Brazil.", text: "I'm from Brazil, from São Paulo. What about you?" },
        { cue: "Yes.", text: "Yes, it's my first time here. How about you?" },
        { cue: "Bye. (walks away)", text: "It was really nice talking to you. Enjoy your trip!" },
        { cue: "Why you here?", text: "So, what brings you here?" }
      ] },
      { type: "roleplay", who: "A fellow traveler", who_pt: "Outro viajante", title: "A chat on the tour", title_pt: "Uma conversa no passeio", turns: [
        { ask: "Hey! Beautiful day for a tour, huh?", ask_pt: "Oi! Dia lindo para um passeio, né?", answer: "Yes, it's perfect! So, what brings you here?" },
        { ask: "Just a little vacation with my wife. We're from Toronto. How about you?", ask_pt: "Só umas feriazinhas com minha esposa. Somos de Toronto. E você?", answer: pk("I'm from Brazil, from São Paulo. I'm here on vacation.", "I'm from Brazil. I'm here for a conference.", "We're from Brazil, here on vacation with our kids.", "I'm from Brazil. I'm here to study English.") },
        { ask: "Oh, Brazil! I've always wanted to go. How long are you staying?", ask_pt: "Ah, o Brasil! Sempre quis ir. Quanto tempo vai ficar?", answer: pk("Ten days. And you?", "Just four days. And you?", "Ten days. And you?", "Three months. And you?") },
        { ask: "One week. What have you seen so far?", ask_pt: "Uma semana. O que você já viu até agora?", answer: "The museum and the park. They were amazing. What do you recommend?" },
        { ask: "Oh, you have to try the food market. It's incredible.", ask_pt: "Ah, você precisa conhecer o mercado de comida. É incrível.", answer: "Great tip, thanks! It was really nice talking to you." }
      ] },
      hot("Hot Take: keep the ball going", "Improviso: mantenha a bola rolando"),
      { type: "line" }
    ]
  },
  {
    day: 20, title: "Phone Calls and Reservations", title_pt: "Ligações e reservas", focus: "phone", minutes: 17,
    summary: "No face to help you. Spell it, confirm it, repeat it back.",
    summary_pt: "Sem rosto para ajudar. Soletre, confirme, repita.",
    prompt: {
      text: "Call a restaurant: book a table, then call again to change the reservation.",
      text_pt: "Ligue para um restaurante: reserve uma mesa e depois ligue de novo para mudar a reserva.",
      starter: "Hi, I'd like to book a table for ___.",
      frame: ["The reservation", "My name, spelled", "Repeat it back"],
      frame_pt: ["A reserva", "Meu nome, soletrado", "Repetir para confirmar"],
      suggestions: ["Booking a table", "Changing your reservation", "Calling to book a tour or a car"],
      suggestions_pt: ["Reservando uma mesa", "Mudando a reserva", "Ligando para reservar um passeio ou um carro"],
      byPack: pk([
        "Hi, I'd like to book a table for two at eight o'clock on Friday. The name is Morgan: M, O, R, G, A, N. Could we sit outside, if possible? My number is five, five, five, two, one, eight, four, six, nine, zero. So that's Friday at eight, for two. Perfect. Thank you.",
        "Hi, I have a reservation for Friday at eight, under Morgan. I'd like to change it, please. Could we come at seven thirty instead? And we're three people now, not two. Is that okay? Great. So, Friday at seven thirty, for three. Thank you so much.",
        "Hi, I'd like to book the sunset boat tour for two people, on Saturday. Do you have any spots left? Great. The name is Morgan, M, O, R, G, A, N. Where do we meet, and what time? Pier thirteen, at five fifteen. Thirteen, one three? Perfect. Thank you.",
      ], [
        "Hi, I'd like to book a table for four at eight o'clock on Thursday. It's a business dinner. The name is Morgan: M, O, R, G, A, N. Could we have a quiet table, please? My number is five, five, five, two, one, eight, four, six, nine, zero. So that's Thursday at eight, for four. Thank you.",
        "Hi, I have a reservation for Thursday at eight, under Morgan. I'd like to change it, please. Our meeting is running late. Could we come at eight thirty instead? And we're five people now. Is that okay? Great. So, Thursday at eight thirty, for five. Thank you.",
        "Hi, I'd like to book a car to the airport for Friday morning. The name is Morgan, M, O, R, G, A, N. I'm at the Hilton on Lake Street. My flight is at ten, so could you pick me up at seven fifteen? Seven fifteen, yes. Perfect. Thank you.",
      ], [
        "Hi, I'd like to book a table for four at six o'clock on Saturday. Two adults and two kids. The name is Morgan: M, O, R, G, A, N. Could we get a high chair, please? My number is five, five, five, two, one, eight, four, six, nine, zero. So that's Saturday at six, for four. Thank you.",
        "Hi, I have a reservation for Saturday at six, under Morgan. I'd like to change it, please. The kids are very tired today. Could we come tomorrow at six instead? Same number of people, four. Is that okay? Great. So, Sunday at six, for four. Thank you so much.",
        "Hi, I'd like to book a family ticket for the dolphin show on Sunday. Two adults and two kids. The name is Morgan, M, O, R, G, A, N. What time does it start? Eleven fifteen? And should we arrive early? Thirty minutes before. Perfect. Thank you.",
      ], [
        "Hi, I'd like to book a table for six at eight o'clock on Friday. It's a birthday dinner for a friend. The name is Morgan: M, O, R, G, A, N. Could you put a candle on the dessert? My number is five, five, five, two, one, eight, four, six, nine, zero. So that's Friday at eight, for six. Thank you.",
        "Hi, I have a reservation for Friday at eight, under Morgan. I'd like to change it, please. Could we come at nine instead? And we're eight people now, not six. Is that okay? Great. So, Friday at nine, for eight. Thank you so much.",
        "Hi, I'd like to book an appointment to open a bank account. I'm a student, from Brazil. The name is Morgan, M, O, R, G, A, N. Do you have anything on Tuesday afternoon? Two fifteen? Perfect. What documents should I bring? Thank you.",
      ]),
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "No face, no problem", title_pt: "Sem rosto, sem problema", cards: [
        "On the phone you can't point, smile or show your screen. So slow down a little, and pause between pieces of information.",
        "Spell names and give phone numbers in small groups: five, five, five / two, one, eight / four, six, nine, zero.",
        "Always finish by repeating it back: “So that's Friday at eight, for two.” It catches mistakes before they happen."
      ], cards_pt: [
        "No telefone você não pode apontar, sorrir ou mostrar a tela. Então desacelere um pouco e faça pausas entre as informações.",
        "Soletre nomes e diga telefones em grupos pequenos: five, five, five / two, one, eight / four, six, nine, zero.",
        "Sempre termine repetindo: “So that's Friday at eight, for two.” Isso pega os erros antes que aconteçam."
      ], repeat: ["I'd like to book a table for two at eight.", "The name is Morgan: M, O, R, G, A, N.", "So that's Friday at eight, for two."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Table. Two. Eight.", text: "I'd like to book a table for two at eight." },
        { cue: "Hello? Hello?", text: "Sorry, the connection is bad. Could you repeat that?" },
        { cue: "Change.", text: "I'd like to change my reservation, please." },
        { cue: "(hangs up without checking)", text: "So that's Friday at eight, for two. Is that right?" }
      ] },
      { type: "roleplay", who: "Restaurant (on the phone)", who_pt: "Restaurante (ao telefone)", title: "Booking by phone", title_pt: "Reservando por telefone", turns: [
        { ask: "Good afternoon, Luigi's. How can I help you?", ask_pt: "Boa tarde, Luigi's. Como posso ajudar?", answer: pk("Hi, I'd like to book a table for two at eight on Friday.", "Hi, I'd like to book a table for four at eight on Thursday.", "Hi, I'd like to book a table for four at six on Saturday.", "Hi, I'd like to book a table for six at eight on Friday.") },
        { ask: "Let me check. Yes, we have a table. What's the name?", ask_pt: "Deixa eu ver. Sim, temos uma mesa. Qual é o nome?", answer: "Morgan. M, O, R, G, A, N." },
        { ask: "Sorry, was that M as in Mike?", ask_pt: "Desculpe, é M de Mike?", answer: "Yes, M as in Mike. Morgan." },
        { ask: "And a phone number, please?", ask_pt: "E um telefone, por favor?", answer: "Five, five, five, two, one, eight, four, six, nine, zero." },
        { ask: "Perfect, you're all set.", ask_pt: "Perfeito, está tudo certo.", answer: pk("So that's Friday at eight, for two. Thank you!", "So that's Thursday at eight, for four. Thank you!", "So that's Saturday at six, for four. Thank you!", "So that's Friday at eight, for six. Thank you!") }
      ] },
      read("TR_DAY20", "Daily Read: clear on the phone", "Leitura do dia: claro ao telefone"),
      hot("Hot Take: spell, confirm, repeat back", "Improviso: soletre, confirme, repita"),
      { type: "line" }
    ]
  },
  {
    day: 21, title: "Delays and Lost Bags", title_pt: "Atrasos e malas perdidas", focus: "problem", minutes: 17,
    summary: "What happened, what I need, by when. Three steps for any problem.",
    summary_pt: "O que aconteceu, o que eu preciso, até quando. Três passos para qualquer problema.",
    prompt: {
      text: "Your flight is canceled and your bag is lost. Explain it in three steps.",
      text_pt: "Seu voo foi cancelado e sua mala sumiu. Explique em três passos.",
      starter: "Hi. My flight was canceled, and ___.",
      frame: ["What happened", "What I need", "By when"],
      frame_pt: ["O que aconteceu", "O que eu preciso", "Até quando"],
      suggestions: ["At the airline desk", "At the lost baggage office", "Calling the hotel to say you'll be late"],
      suggestions_pt: ["No balcão da companhia aérea", "No balcão de bagagem extraviada", "Ligando para o hotel para avisar do atraso"],
      byPack: pk([
        "Hi. My flight to Miami was canceled, and I need to get there today. I have a hotel booked for tonight. Could you put me on the next flight? If there's nothing today, I need a hotel near the airport and a meal voucher. Thank you.",
        "Hi. My bag didn't arrive. I was on flight two-eighteen from Chicago. Here's my baggage tag. It's a big blue suitcase. I need my clothes and my medicine, so I need it by tomorrow morning. Can you send it to my hotel? And who can I call to check?",
        "Hi, this is Alex Morgan. I have a reservation for tonight. My flight was canceled, so I'll arrive tomorrow morning, not tonight. Could you keep my room, please? I don't want to lose the reservation. Thank you so much.",
      ], [
        "Hi. My flight to Chicago was canceled, and I have a meeting there at nine tomorrow morning. I need to arrive tonight. Could you put me on the next flight, or another airline? If it's not possible, I need a hotel and a receipt for my company.",
        "Hi. My bag didn't arrive. I was on flight two-eighteen. Here's my baggage tag. It's a black suitcase with my suits and my presentation materials. I need it by seven tomorrow morning. Can you send it to the Hilton? Could you give me a reference number?",
        "Hi, this is Alex Morgan. I have a reservation for tonight. My flight was canceled, so I'll arrive tomorrow at around six in the morning. Could you keep my room, please? And could I check in early? I have a meeting at nine. Thank you.",
      ], [
        "Hi. Our flight to Orlando was canceled, and we're four people, with two small kids. We need to fly today, if possible, all together. If there's nothing today, we need a hotel room for a family, and food for the kids. Thank you for your help.",
        "Hi. One of our bags didn't arrive. We were on flight two-eighteen. Here's the baggage tag. It's a red suitcase with the kids' clothes and toys. We need it by tomorrow. Can you send it to our apartment? Can we buy some clothes and get the money back?",
        "Hi, this is Alex Morgan. We have a family room booked for tonight. Our flight was canceled, so we'll arrive tomorrow afternoon. Could you keep the room, please? And could we still have the crib? Thank you so much.",
      ], [
        "Hi. My flight to Boston was canceled, and my host family is waiting for me tonight. Could you put me on the next flight? If there's nothing today, I need a hotel near the airport. I'm a student, and I can't pay for a hotel. Thank you.",
        "Hi. My bag didn't arrive. I was on flight two-eighteen. Here's my baggage tag. It's a big green suitcase, with my books and my clothes for three months. I need it by Monday, when my classes start. Can you send it to my host family's address?",
        "Hi, it's Alex, the new student from Brazil. My flight was canceled, so I'll arrive tomorrow morning, not tonight. I'm so sorry. Could you still pick me up at the airport? I'll send you the new time. Thank you so much.",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Three steps for any problem", title_pt: "Três passos para qualquer problema", cards: [
        "When something goes wrong, use three steps: what happened, what I need, by when. “My bag didn't arrive. I need it at my hotel. By tomorrow morning.”",
        "Leave the story out. The agent needs facts: your flight number, your tag, your address.",
        "Before you leave the desk, ask: “Could I have a reference number?” and “Who can I call to check?”"
      ], cards_pt: [
        "Quando algo dá errado, use três passos: o que aconteceu, o que eu preciso, até quando. “My bag didn't arrive. I need it at my hotel. By tomorrow morning.”",
        "Deixe a história de lado. O atendente precisa de fatos: o número do voo, a etiqueta, o endereço.",
        "Antes de sair do balcão, pergunte: “Could I have a reference number?” e “Who can I call to check?”"
      ], repeat: ["My bag didn't arrive.", "I need it by tomorrow morning.", "Could I have a reference number?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Flight cancel! Now what?", text: "My flight was canceled. What are my options?" },
        { cue: "Bag no.", text: "My bag didn't arrive. What should I do?" },
        { cue: "Tomorrow, please!", text: "I need it by tomorrow morning." },
        { cue: "Number?", text: "Could I have a reference number, please?" }
      ] },
      { type: "roleplay", who: "Baggage agent", who_pt: "Atendente de bagagem", title: "At the lost baggage office", title_pt: "No balcão de bagagem extraviada", turns: [
        { ask: "Hi. How can I help you?", ask_pt: "Oi. Como posso ajudar?", answer: "Hi. My bag didn't arrive. What should I do?" },
        { ask: "I'm sorry. Do you have your baggage tag?", ask_pt: "Sinto muito. Você tem a etiqueta da bagagem?", answer: "Yes, here it is. I was on flight two-eighteen." },
        { ask: "Thanks. Can you describe the bag?", ask_pt: "Obrigada. Pode descrever a mala?", answer: pk("It's a big blue suitcase.", "It's a black suitcase, medium size.", "It's a red suitcase with a sticker.", "It's a big green suitcase.") },
        { ask: "It's still in Chicago. It'll be on the next flight. Where should we send it?", ask_pt: "Ainda está em Chicago. Vai no próximo voo. Para onde devemos mandar?", answer: pk("To the Park Hotel, on Fifth Avenue. I need it by tomorrow morning.", "To the Hilton, on Lake Street. I need it by seven tomorrow.", "To our apartment on Palm Drive. We need it by tomorrow.", "To twenty-two Elm Street, in Cambridge. I need it by Monday.") },
        { ask: "No problem. Here's your file.", ask_pt: "Sem problema. Aqui está o seu registro.", answer: "Thank you. Could I have a reference number, please?" }
      ] },
      hot("Hot Take: what, what I need, by when", "Improviso: o quê, do que preciso, até quando"),
      { type: "line" }
    ]
  },
  {
    day: 22, title: "Pharmacy and Doctor", title_pt: "Farmácia e médico", focus: "health", minutes: 17,
    summary: "Describe how you feel with simple words: where, how long, how bad.",
    summary_pt: "Descreva como você se sente com palavras simples: onde, há quanto tempo, quanto dói.",
    prompt: {
      text: "Ask a pharmacist for help: say what's wrong, since when, and how bad it is.",
      text_pt: "Peça ajuda ao farmacêutico: diga o que tem, desde quando e o quanto incomoda.",
      starter: "Hi, I need something for ___.",
      frame: ["What's wrong", "Since when", "How bad, and allergies"],
      frame_pt: ["O que eu tenho", "Desde quando", "Quanto incomoda, e alergias"],
      suggestions: ["At the pharmacy", "At a walk-in clinic", "Asking how to take the medicine"],
      suggestions_pt: ["Na farmácia", "Numa clínica sem hora marcada", "Perguntando como tomar o remédio"],
      byPack: pk([
        "Hi, I need something for a headache, please. It started this morning, and it's getting worse. I also have a sore throat and a little fever. I'm not allergic to anything. How many should I take, and how often? Thank you for your help.",
        "Hi. I hurt my ankle yesterday, on a hike. It's swollen, and it hurts when I walk. I think it's not broken, but I'm not sure. Do I need to see a doctor? Is there a clinic near here? And does my travel insurance work here?",
        "Excuse me, how should I take this? Two pills, every six hours? With food? Okay. Can I drink alcohol with it? No? Okay, no problem. And if I don't feel better in two days, what should I do? Thank you so much.",
      ], [
        "Hi, I need something for a headache, please. It started this morning, and I have a big presentation this afternoon. I also have a sore throat. I'm not allergic to anything. Is there something that won't make me sleepy? Thank you for your help.",
        "Hi. I've had a stomachache since last night. I think it was something I ate at dinner. I feel sick, and I have meetings all day. Do I need to see a doctor? Is there a clinic near the convention center? And does my company insurance work here?",
        "Excuse me, how should I take this? Two pills, every six hours? With food? Okay. Will it make me sleepy? I have to drive tomorrow. No? Good. And if I don't feel better in two days, what should I do? Thank you.",
      ], [
        "Hi, I need something for my daughter, please. She's six, and she has a fever and an earache. It started last night. She's not allergic to anything. Do you have something for children? How much should she take? Thank you for your help.",
        "Hi. My son fell at the playground and cut his knee. It's not deep, but it's bleeding a little. Do you have bandages for kids, and something to clean it? Should we see a doctor? Is there a clinic near here? Thank you.",
        "Excuse me, how should she take this? Five milliliters, every eight hours? With food? Okay. Is it okay with her other medicine, for allergies? Yes? Good. And if the fever doesn't go down, what should we do? Thank you so much.",
      ], [
        "Hi, I need something for a cold, please. It started three days ago, and it's getting worse. I have a sore throat, a cough, and a little fever. I'm allergic to penicillin. What do you recommend? And how often should I take it? Thank you.",
        "Hi. I've had a bad cough for a week, and I can't sleep well. I'm a student here, from Brazil. Do I need to see a doctor? Does my student insurance work at the clinic? Here's my insurance card. Thank you for your help.",
        "Excuse me, how should I take this? One pill, twice a day? With food? Okay. Can I take it with coffee? Yes? Good. And if I don't feel better by Monday, what should I do? Go to the student health center? Okay. Thank you.",
      ]),
      wordBank: ["headache", "sore throat", "fever", "stomachache", "cough", "allergic", "every six hours", "with food"]
    },
    steps: [
      cold,
      { type: "gym" },
      { type: "learn", title: "Where, how long, how bad", title_pt: "Onde, há quanto tempo, quanto dói", cards: [
        "Body words + ache: headache, stomachache, earache, backache. Or “My ___ hurts”: My ankle hurts. My back hurts.",
        "Then two facts: since when (it started this morning, for three days) and how bad (a little, a lot, it's getting worse).",
        "Always say your allergies, and ask how to take it: “How many, and how often? With food?”"
      ], cards_pt: [
        "Partes do corpo + ache: headache, stomachache, earache, backache. Ou “My ___ hurts”: My ankle hurts. My back hurts.",
        "Depois, dois fatos: desde quando (it started this morning, for three days) e quanto incomoda (a little, a lot, it's getting worse).",
        "Sempre diga suas alergias e pergunte como tomar: “How many, and how often? With food?”"
      ], repeat: ["I have a headache and a sore throat.", "It started this morning.", "How many should I take, and how often?"] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Head… pain…", text: "I need something for a headache, please." },
        { cue: "Since today.", text: "It started this morning." },
        { cue: "Worse, worse.", text: "It's getting worse." },
        { cue: "How take?", text: "How should I take this?" }
      ] },
      { type: "roleplay", who: "Pharmacist", who_pt: "Farmacêutica", title: "At the pharmacy", title_pt: "Na farmácia", turns: [
        { ask: "Hi there. What can I help you with?", ask_pt: "Oi. Em que posso ajudar?", answer: pk("I need something for a headache, please.", "I need something for a headache, please.", "I need something for my daughter. She has a fever.", "I need something for a cold, please.") },
        { ask: "Okay. How long have you had it?", ask_pt: "Certo. Desde quando está assim?", answer: pk("Since this morning.", "Since this morning.", "Since last night.", "For three days.") },
        { ask: "Any other symptoms? Fever, a cough?", ask_pt: "Algum outro sintoma? Febre, tosse?", answer: "Yes, a sore throat and a little fever." },
        { ask: "Are you allergic to any medication?", ask_pt: "Tem alergia a algum remédio?", answer: pk("No, I'm not allergic to anything.", "No, I'm not allergic to anything.", "No, she's not allergic to anything.", "Yes, I'm allergic to penicillin.") },
        { ask: "Then try these. Two tablets every six hours, with food.", ask_pt: "Então experimente estes. Dois comprimidos a cada seis horas, com comida.", answer: "Two every six hours, with food. Thank you." }
      ] },
      read("TR_DAY22", "Daily Read: clear when it matters", "Leitura do dia: claro quando importa"),
      hot("Hot Take: where, how long, how bad", "Improviso: onde, há quanto tempo, quanto dói"),
      { type: "line" }
    ]
  },
  {
    day: 23, title: "Asking for Help", title_pt: "Pedindo ajuda", focus: "calm", minutes: 17,
    summary: "A lost passport, a stolen phone. Stay calm, slow down, and be clear.",
    summary_pt: "Passaporte perdido, celular roubado. Fique calmo, desacelere e seja claro.",
    prompt: {
      text: "Report a lost passport: what happened, where and when, and what you need.",
      text_pt: "Comunique a perda do passaporte: o que aconteceu, onde e quando, e o que você precisa.",
      starter: "Excuse me, can you help me, please? I lost ___.",
      frame: ["What happened", "Where and when", "What I need"],
      frame_pt: ["O que aconteceu", "Onde e quando", "O que eu preciso"],
      suggestions: ["At a police station", "Your phone was stolen", "Calling your embassy or consulate"],
      suggestions_pt: ["Numa delegacia", "Seu celular foi roubado", "Ligando para a embaixada ou consulado"],
      byPack: pk([
        "Excuse me, can you help me, please? I lost my passport. I think it was this afternoon, between the museum and the subway. I'm flying home on Sunday. I need a police report for my consulate. My name is Alex Morgan, and I'm staying at the Park Hotel.",
        "Excuse me, I need help. Someone stole my phone, about ten minutes ago, on the train. It's a black phone, in a blue case. I need a police report for my insurance. Could I also use a phone to call my bank? Thank you.",
        "Hello, I'm a Brazilian citizen, and I lost my passport here in New York. I'm flying home on Sunday. I have a police report. What do I need to get an emergency passport? Can I make an appointment for tomorrow morning? Thank you.",
      ], [
        "Excuse me, can you help me, please? I lost my passport. I think it was this afternoon, at the convention center or in the taxi. I'm flying home on Friday. I need a police report for my consulate. My name is Alex Morgan, and I'm staying at the Hilton.",
        "Excuse me, I need help. Someone stole my laptop bag, about ten minutes ago, in the hotel lobby. It's a black bag, with my laptop and my company documents. I need a police report for my company. Could you check the cameras, please?",
        "Hello, I'm a Brazilian citizen, and I lost my passport here in Chicago. I'm on a business trip, flying home on Friday. I have a police report. What do I need to get an emergency passport? Is it possible to get it by Thursday? Thank you.",
      ], [
        "Excuse me, can you help me, please? I lost my son's passport. I think it was this afternoon, at the theme park. We're flying home on Sunday. I need a police report for our consulate. My name is Alex Morgan, and we're staying on Palm Drive.",
        "Excuse me, I need help. I can't find my daughter. She's seven, she has brown hair, and she's wearing a yellow dress. I saw her five minutes ago, next to the carousel. Her name is Bia. Please, can you help me find her?",
        "Hello, I'm a Brazilian citizen, and my son lost his passport here in Orlando. He's nine. We're flying home on Sunday. I have a police report. What do we need to get an emergency passport for a child? Thank you.",
      ], [
        "Excuse me, can you help me, please? I lost my passport. I think it was last night, at a party near the university. My visa is in it. I need a police report for my consulate. My name is Alex Morgan, and I live at twenty-two Elm Street.",
        "Excuse me, I need help. Someone stole my phone, about ten minutes ago, on the bus. It's a white phone, in a green case. I need a police report. Could I also use a phone to call my host family? They're waiting for me. Thank you.",
        "Hello, I'm a Brazilian student, and I lost my passport here in Boston. My student visa was in it. I have a police report. What do I need to get a new passport? And what happens to my visa? Thank you for your help.",
      ]),
    },
    steps: [
      cold,
      { type: "gym", twisters: true },
      { type: "learn", title: "Calm, slow, clear", title_pt: "Calmo, devagar, claro", cards: [
        "In a stressful moment, your English may disappear. That's normal. Breathe, and start with one simple line: “Can you help me, please?”",
        "Then the facts, slowly: what happened, where and when, what you need. Short sentences are your friends.",
        "Say your name, where you're staying and when you fly home. Those three facts open every door."
      ], cards_pt: [
        "Num momento de estresse, seu inglês pode sumir. É normal. Respire e comece com uma frase simples: “Can you help me, please?”",
        "Depois, os fatos, devagar: o que aconteceu, onde e quando, o que você precisa. Frases curtas são suas amigas.",
        "Diga seu nome, onde está hospedado e quando volta. Esses três fatos abrem todas as portas."
      ], repeat: ["Can you help me, please?", "I lost my passport.", "I need a police report."] },
      { type: "repeat", title: "Tourist → traveler", title_pt: "Turista → viajante", items: [
        { cue: "Help! Passport!", text: "Can you help me, please? I lost my passport." },
        { cue: "Thief! Phone!", text: "Someone stole my phone." },
        { cue: "Paper for police.", text: "I need a police report, please." },
        { cue: "Sunday, go home.", text: "I'm flying home on Sunday." }
      ] },
      { type: "roleplay", who: "Police officer", who_pt: "Policial", title: "At the police station", title_pt: "Na delegacia", turns: [
        { ask: "Hi. What seems to be the problem?", ask_pt: "Oi. Qual é o problema?", answer: pk("I lost my passport.", "I lost my passport.", "I lost my son's passport.", "I lost my passport.") },
        { ask: "Okay. When and where did you last see it?", ask_pt: "Certo. Quando e onde você o viu pela última vez?", answer: pk("This afternoon, at the museum.", "This afternoon, at the convention center.", "This afternoon, at the theme park.", "Last night, at a party near the university.") },
        { ask: "Can I have your full name, please?", ask_pt: "Pode me dizer seu nome completo?", answer: "Alex Morgan. M, O, R, G, A, N." },
        { ask: "And where are you staying?", ask_pt: "E onde você está hospedado?", answer: pk("At the Park Hotel, on Fifth Avenue.", "At the Hilton, on Lake Street.", "In an apartment on Palm Drive.", "At twenty-two Elm Street, in Cambridge.") },
        { ask: "Alright. I'll write up a report. Anything else?", ask_pt: "Certo. Vou fazer um boletim. Mais alguma coisa?", answer: "Yes. Could I have a copy for my consulate, please?" }
      ] },
      hot("Hot Take: calm, slow, clear", "Improviso: calmo, devagar e claro"),
      { type: "line" }
    ]
  },
  {
    day: 24, title: "Final Checkpoint: The Travel Day", title_pt: "Checkpoint final: O dia de viagem", focus: "final", minutes: 25, boss: true, final: true,
    summary: "Four weeks ago you recorded your starting line. Today, a whole travel day, from landing to dinner.",
    summary_pt: "Quatro semanas atrás, você gravou seu ponto de partida. Hoje, um dia inteiro de viagem, do pouso ao jantar.",
    prompt: {
      text: "Introduce yourself and your trip: who you are, where you're going, and why.",
      text_pt: "Apresente você e sua viagem: quem você é, para onde vai e por quê.",
      starter: "Hi, I'm Alex. I'm going to ___.",
      frame: ["Who I am", "Where I'm going", "Why, and for how long"],
      frame_pt: ["Quem eu sou", "Para onde vou", "Por quê, e por quanto tempo"],
      suggestions: [],
    },
    steps: [
      { type: "record", role: "final-free", mode: "free", seconds: 120, target: 45, title: "Round 1 · The Mirror (your Day 1 prompt)", title_pt: "Rodada 1 · O espelho (o tema do seu Dia 1)", compareBaseline: "free" },
      { type: "record", role: "final-read", mode: "read", script: "TR_BASELINE", seconds: 90, title: "Round 2 · The Clean Read (your Day 1 text)", title_pt: "Rodada 2 · A leitura limpa (o texto do seu Dia 1)", compareBaseline: "read" },
      { type: "roleplay", final: true, who: "The Travel Day", who_pt: "O dia de viagem", title: "Round 3 · The Travel Day", title_pt: "Rodada 3 · O dia de viagem", turns: [
        { who: "Immigration officer", who_pt: "Agente da imigração", ask: "Good morning. What's the purpose of your visit?", ask_pt: "Bom dia. Qual é o motivo da sua visita?", answer: pk("I'm here on vacation, for ten days.", "I'm here on business, for a conference.", "We're here on vacation, with our kids.", "I'm here to study English, for three months.") },
        { who: "Taxi driver", who_pt: "Motorista de táxi", ask: "Hi there. Where to?", ask_pt: "Oi. Para onde?", answer: pk("Two-fifty Fifth Avenue, please. The Park Hotel.", "Three-fifteen Lake Street, please. The Hilton.", "Fifteen Ocean Drive, please. The Sunset Inn.", "Twenty-two Elm Street, in Cambridge, please.") },
        { who: "Hotel receptionist", who_pt: "Recepcionista do hotel", ask: "Welcome! I'm sorry, but your room isn't ready yet. It'll be about two hours.", ask_pt: "Bem-vindo! Desculpe, mas seu quarto ainda não está pronto. Vai levar umas duas horas.", answer: "No problem. Could I leave my bags here, please?" },
        { who: "Hotel receptionist", who_pt: "Recepcionista do hotel", ask: "Of course. Is there anything else I can do for you?", ask_pt: "Claro. Posso fazer mais alguma coisa por você?", answer: "Yes. What do you recommend for dinner near here?" },
        { who: "Waiter", who_pt: "Garçom", ask: "Hi, folks! Ready to order?", ask_pt: "Oi, pessoal! Prontos para pedir?", answer: "Yes. Before we order, I'm allergic to nuts. Is the chicken okay?" },
        { who: "Waiter", who_pt: "Garçom", ask: "Here's your check. Oh, and the card reader is down tonight. Cash only, sorry.", ask_pt: "Aqui está a conta. Ah, e a maquininha está fora do ar hoje. Só dinheiro, infelizmente.", surprise: true, answer: "Oh, I see. Is there an ATM near here? I'll be right back." }
      ] },
      { type: "final" }
    ]
  }
];
