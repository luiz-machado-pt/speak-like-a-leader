// Leader Studio: learn delivery from great speeches, then use the same techniques in your own words.
// The app never imitates a speaker's voice: you watch the official recording on the archive's own
// site, and the app's own voice demonstrates the technique.
// Passages are one short line from each speech, linked to an official source.
// `embed` is the YouTube video the official archive itself embeds on its page (played in the app,
// without leaving it). `clip: [start, end]` (seconds) plays only the part with the passage. Speeches without a verified official video keep a link to the official source.
// In a passage, "/" marks a short pause and "//" a long one.
export const SPEECHES = [
  {
    id: "obama-farewell", kind: "video", embed: "QDyjUIsD-wQ", clip: [3014, 3062], speaker: "Barack Obama", country: "United States", title: "Farewell Address", where: "Chicago", date: "January 10, 2017",
    country_pt: "Estados Unidos", title_pt: "Discurso de despedida", date_pt: "10 de janeiro de 2017",
    url: "https://obamawhitehouse.archives.gov/photos-and-video/video/2017/01/10/farewell-address-american-people", linkLabel: "Watch the official video", source: "the Obama White House archives", linkLabel_pt: "Assistir ao vídeo oficial", source_pt: "o arquivo da Casa Branca de Obama",
    technique: "pause", focus: "The pause before the point", focus_pt: "A pausa antes do ponto principal",
    notice: [
      "Two very short sentences instead of one long one. The period does the work.",
      "The point moves from “my” to “yours”: the last word is the message.",
      "Listen for how long he waits before the final words."
    ],
    notice_pt: [
      "Duas frases bem curtas em vez de uma longa. O ponto final faz o trabalho.",
      "A ideia passa de “my” (minha) para “yours” (de vocês): a última palavra é a mensagem.",
      "Repare em quanto tempo ele espera antes das últimas palavras."
    ],
    passage: "I'm asking you to believe. // Not in my ability to bring about change // but in yours."
  },
  {
    id: "mandela-inauguration", kind: "video", embed: "h6BNT25klgY", clip: [58, 83], speaker: "Nelson Mandela", country: "South Africa", title: "Inauguration as President", where: "Pretoria", date: "May 10, 1994",
    country_pt: "África do Sul", title_pt: "Posse como presidente", date_pt: "10 de maio de 1994",
    url: "https://www.gov.za/news/speeches/president-nelson-mandela-1994-presidential-inauguration-10-may-1994", linkLabel: "Read the official transcript", source: "the inauguration recording · official text on the South African Government website", linkLabel_pt: "Ler a transcrição oficial", source_pt: "a gravação da posse · texto oficial no site do governo da África do Sul",
    technique: "landing", focus: "Repeat the frame, land the ending", focus_pt: "Repita a estrutura, pouse o final",
    notice: [
      "The same opening words start each sentence. The listener knows the frame, so only the new word matters.",
      "Each sentence is short and complete, and ends on the same two words.",
      "Say each one as a full statement: voice down at the end, then silence."
    ],
    notice_pt: [
      "As mesmas palavras abrem cada frase. Quem ouve já conhece a estrutura, então só a palavra nova importa.",
      "Cada frase é curta e completa, e termina com as mesmas duas palavras.",
      "Diga cada uma como uma afirmação completa: voz para baixo no final, depois silêncio."
    ],
    passage: "Let there be justice / for all. // Let there be peace / for all."
  },
  {
    id: "malala-un", kind: "video", embed: "3rNhZu3ttIU", clip: [975, 1010], speaker: "Malala Yousafzai", country: "Pakistan", title: "Address to the UN Youth Assembly", where: "United Nations, New York", date: "July 12, 2013",
    country_pt: "Paquistão", title_pt: "Discurso na Assembleia da Juventude da ONU", where_pt: "Nações Unidas, Nova York", date_pt: "12 de julho de 2013",
    url: "https://media.un.org/unifeed/en/asset/u130/u130712b", linkLabel: "Watch the official UN video", source: "the United Nations", linkLabel_pt: "Assistir ao vídeo oficial da ONU", source_pt: "as Nações Unidas",
    technique: "three", focus: "The list that builds", focus_pt: "A lista que cresce",
    notice: [
      "A list of small, simple things, each starting with the same word: “one.”",
      "Every item is two words. Short items are easy to say and easy to remember.",
      "The list builds to a big ending. Slow down for the last four words."
    ],
    notice_pt: [
      "Uma lista de coisas pequenas e simples, cada uma começando com a mesma palavra: “one”.",
      "Cada item tem duas palavras. Itens curtos são fáceis de dizer e de lembrar.",
      "A lista cresce até um grande final. Desacelere nas últimas quatro palavras."
    ],
    passage: "One child, / one teacher, / one book / and one pen // can change the world."
  },
  {
    id: "jobs-stanford", kind: "video", embed: "UF8uR6Z6KLc", clip: [20, 55], speaker: "Steve Jobs", country: "United States · Apple", title: "Stanford Commencement Address", where: "Stanford University, California", date: "June 12, 2005",
    country_pt: "Estados Unidos · Apple", title_pt: "Discurso de formatura em Stanford", where_pt: "Universidade Stanford, Califórnia", date_pt: "12 de junho de 2005",
    url: "https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says", linkLabel: "Read Stanford's official text", source: "Stanford University", linkLabel_pt: "Ler o texto oficial de Stanford", source_pt: "a Universidade Stanford",
    technique: "signpost", focus: "Tell them the plan, then keep it", focus_pt: "Anuncie o plano e cumpra",
    notice: [
      "In his first minute he says exactly what is coming: three stories. The audience relaxes because they know the plan.",
      "Then three tiny sentences: “That's it. No big deal. Just three stories.” Short sentences sound calm and sure.",
      "He repeats the number at the end, so the plan sticks. Then he really tells three stories, and nothing else."
    ],
    notice_pt: [
      "No primeiro minuto, ele diz exatamente o que vem: três histórias. O público relaxa porque conhece o plano.",
      "Depois, três frases minúsculas: “That's it. No big deal. Just three stories.” Frases curtas soam calmas e seguras.",
      "Ele repete o número no final, para o plano ficar na memória. Depois conta mesmo três histórias, e nada mais."
    ],
    passage: "Today I want to tell you three stories from my life. // That's it. / No big deal. // Just three stories."
  },
  {
    id: "gates-harvard", kind: "video", embed: "zPx5N6Lh3sw", clip: [205, 229], speaker: "Bill Gates", country: "United States · Microsoft", title: "Harvard Commencement Address", where: "Harvard University, Massachusetts", date: "June 7, 2007",
    country_pt: "Estados Unidos · Microsoft", title_pt: "Discurso de formatura em Harvard", where_pt: "Universidade Harvard, Massachusetts", date_pt: "7 de junho de 2007",
    url: "https://news.harvard.edu/gazette/story/2007/06/remarks-of-bill-gates-harvard-commencement-2007/", linkLabel: "Read Harvard's official text", source: "Harvard University", linkLabel_pt: "Ler o texto oficial de Harvard", source_pt: "a Universidade Harvard",
    technique: "opener", focus: "A light opener about yourself", focus_pt: "Uma abertura leve sobre si mesmo",
    notice: [
      "He left Harvard to start Microsoft and never finished his degree. That day Harvard gave him an honorary one, so he opens with a joke about himself.",
      "Listen to the stop after “to say this.” He waits, and the room waits with him. The laugh comes because of the wait.",
      "He is not a showman, and it doesn't matter: a clear setup, one pause, a short line to finish."
    ],
    notice_pt: [
      "Ele saiu de Harvard para fundar a Microsoft e nunca terminou a faculdade. Naquele dia, Harvard lhe deu um diploma honorário, então ele abre com uma piada sobre si mesmo.",
      "Ouça a parada depois de “to say this”. Ele espera, e a plateia espera com ele. A risada vem por causa da espera.",
      "Ele não é um showman, e isso não importa: uma preparação clara, uma pausa, uma frase curta para fechar."
    ],
    passage: "I've been waiting more than thirty years to say this: // Dad, / I always told you / I'd come back and get my degree."
  },
  {
    id: "mobama-dnc", kind: "video", embed: "cBxTwFiF9QI", clip: [185, 215], speaker: "Michelle Obama", country: "United States", title: "Democratic National Convention speech", where: "Philadelphia", date: "July 25, 2016",
    country_pt: "Estados Unidos", title_pt: "Discurso na Convenção Nacional Democrata", date_pt: "25 de julho de 2016",
    url: "https://www.youtube.com/watch?v=cBxTwFiF9QI", linkLabel: "Watch the official video", source: "the Democratic National Convention", linkLabel_pt: "Assistir ao vídeo oficial", source_pt: "a Convenção Nacional Democrata",
    technique: "contrast", focus: "Two halves, one change", focus_pt: "Duas metades, uma mudança",
    notice: [
      "Two short halves with the same shape: “they go,” then “we go.”",
      "Only the last word changes: low, then high. That change is the whole message.",
      "A small pause in the middle lets the contrast land. The second half ends down and strong."
    ],
    notice_pt: [
      "Duas metades curtas com o mesmo formato: “they go”, depois “we go”.",
      "Só a última palavra muda: low, depois high. Essa mudança é a mensagem inteira.",
      "Uma pequena pausa no meio deixa o contraste chegar. A segunda metade termina para baixo e firme."
    ],
    passage: "When they go low, // we go high."
  },
  {
    id: "thunberg-un", kind: "video", embed: "KAJsdgTPJpU", clip: [35, 85], speaker: "Greta Thunberg", country: "Sweden", title: "UN Climate Action Summit", where: "United Nations, New York", date: "September 23, 2019",
    country_pt: "Suécia", title_pt: "Cúpula de Ação Climática da ONU", where_pt: "Nações Unidas, Nova York", date_pt: "23 de setembro de 2019",
    url: "https://www.youtube.com/watch?v=KAJsdgTPJpU", linkLabel: "Watch the full speech (PBS NewsHour)", source: "PBS NewsHour", linkLabel_pt: "Assistir ao discurso completo (PBS NewsHour)", source_pt: "a PBS NewsHour",
    technique: "short", focus: "Short sentences, no apology", focus_pt: "Frases curtas, sem pedir desculpas",
    notice: [
      "Two very short sentences: four words, then five. Nothing to hide behind.",
      "Each sentence ends down and stops. No rush, no “sorry,” no filler.",
      "English is her second language. Her accent doesn't matter: the clarity does."
    ],
    notice_pt: [
      "Duas frases bem curtas: quatro palavras, depois cinco. Nada para se esconder atrás.",
      "Cada frase termina para baixo e para. Sem pressa, sem “sorry”, sem vício de linguagem.",
      "O inglês é a segunda língua dela. O sotaque não importa: a clareza, sim."
    ],
    passage: "This is all wrong. // I shouldn't be up here."
  },
];

// Technique drills: the app's voice shows the line without and with the technique, then the learner
// says a sentence from their own work. `check` looks at what was heard.
export const TECHNIQUES = [
  {
    id: "pause", name: "The Pause", line: "Stop for two seconds before your key point.", name_pt: "A pausa", line_pt: "Pare por dois segundos antes do seu ponto principal.",
    how: "Say the set-up. Stop. Count “one, two” in your head. Then say the point. Silence makes people listen.", how_pt: "Diga a preparação. Pare. Conte “um, dois” na cabeça. Depois diga o ponto principal. O silêncio faz as pessoas ouvirem.",
    flat: "So basically what we need from this meeting is a decision.", styled: "We need one thing from this meeting. [w:1500] A decision.",
    frame: "We need one thing from ___. (pause) ___.", example: "We need one thing from this project. (pause) A clear owner.",
    check: "pause"
  },
  {
    id: "opener", name: "The Light Opener", line: "Open with one short, true line about yourself. Then pause.", name_pt: "A abertura leve", line_pt: "Abra com uma frase curta e verdadeira sobre você. Depois faça uma pausa.",
    how: "A small joke about yourself relaxes the room and shows confidence. Keep it short and true, wait for the reaction, then start your real message.", how_pt: "Uma pequena piada sobre você mesmo relaxa a sala e mostra confiança. Seja breve e verdadeiro, espere a reação e depois comece sua mensagem de verdade.",
    flat: "Hello everyone, thank you for having me, I'm going to talk about our quarterly results today.", styled: "I've been looking forward to this all week. [w:1500] Mostly because it means the slides are finally done.",
    frame: "I've been ___ to say this: (pause) ___.", example: "I've been waiting three months to say this: (pause) the new system works.",
    check: "opener"
  },
  {
    id: "three", name: "The Rule of Three", line: "Give three short items. The third one lands.", name_pt: "A regra de três", line_pt: "Dê três itens curtos. O terceiro fecha com força.",
    how: "Three is easy to remember and sounds complete. Keep each item short, pause between them, and make the third the strongest.", how_pt: "Três é fácil de lembrar e soa completo. Mantenha cada item curto, faça uma pausa entre eles e deixe o terceiro como o mais forte.",
    flat: "Our plan includes faster releases and also fewer incidents and customers who are happier.", styled: "Our plan is simple. [p] Faster releases, [p] fewer incidents, [p] happier customers.",
    frame: "Our plan is simple: ___, ___, and ___.", example: "Our plan is simple: one team, one backlog, and one release date.",
    check: "three"
  },
  {
    id: "contrast", name: "The Contrast", line: "Say what it is not, then what it is.", name_pt: "O contraste", line_pt: "Diga o que não é, depois o que é.",
    how: "Put two ideas against each other. The listener hears the difference at once: not this, but that.", how_pt: "Coloque duas ideias uma contra a outra. Quem ouve percebe a diferença na hora: não isto, mas aquilo.",
    flat: "I think this spending could be seen as a kind of investment.", styled: "This is not a cost. [P] It's an investment.",
    frame: "This is not ___. It's ___.", example: "This is not a delay. It's a quality check.",
    check: "contrast"
  },
  {
    id: "landing", name: "The Landing", line: "End the sentence low and strong. Then stop.", name_pt: "O pouso", line_pt: "Termine a frase baixo e firme. Depois pare.",
    how: "A voice that goes up at the end sounds like a question. Let your voice fall on the last word, keep the volume, and stay silent for a moment.", how_pt: "Uma voz que sobe no final soa como pergunta. Deixe a voz descer na última palavra, mantenha o volume e fique em silêncio por um instante.",
    flat: "We will deliver in March?", styled: "We will deliver in March. [P]",
    frame: "We will ___ by ___.", example: "We will finish the migration by Friday.",
    check: "landing"
  },
  {
    id: "signpost", name: "The Signpost", line: "Say how many points you have. Then give them.", name_pt: "O roteiro anunciado", line_pt: "Diga quantos pontos você tem. Depois apresente cada um.",
    how: "Start by telling people the plan: “I have three points.” They relax and follow you. Then say “First…”, “Second…”, “Third…”, and stop when you're done.", how_pt: "Comece contando o plano: “I have three points.” As pessoas relaxam e acompanham você. Depois diga “First…”, “Second…”, “Third…”, e pare quando terminar.",
    flat: "So there are some things about the project, like the budget, and also the dates, and the team as well.", styled: "I have three points today. [P] The budget, [p] the dates, [p] and the team.",
    frame: "I have ___ points today. First, ___. Second, ___. Third, ___.", example: "I have three points today. First, the budget. Second, the dates. Third, the team.",
    check: "signpost"
  },
  {
    id: "short", name: "Short and Sure", line: "Short sentences, said slowly. Your accent is fine.", name_pt: "Curto e seguro", line_pt: "Frases curtas, ditas devagar. Seu sotaque não é problema.",
    how: "Long sentences make you rush and lose the listener. Say one idea per sentence, about ten words or fewer, and let each one end down. Clear and calm beats a perfect accent.", how_pt: "Frases longas fazem você correr e perder quem ouve. Diga uma ideia por frase, com dez palavras ou menos, e termine cada uma para baixo. Claro e calmo vale mais que um sotaque perfeito.",
    flat: "I think that maybe what we should probably try to do is to look again at the plan because the dates are not really working for everybody.", styled: "The dates don't work. [P] Let's change the plan. [P] I'll send a new one today.",
    frame: "___ doesn't work. Let's ___. I'll ___ by ___.", example: "The current process doesn't work. Let's simplify it. I'll share a proposal by Monday.",
    check: "short"
  }
];
