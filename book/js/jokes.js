/* جملة خفيفة على كارت "ميعاد زيارتك" جوه التطبيق، حسب نوع آخر زيارة. كل لغة بلهجتها. */
const JOKES = {
  ar: {
    barber: 'شعرك بيقولك: المقص وحشني ✂️', salon: 'المراية بتسأل عليكي.. نظبط الطلة؟ 💅', clinic: 'صحتك بتقولك: ماتنسانيش 🩺', dentist: 'ضرسك ساكت؟ اطمن عليه قبل ما يتكلم 🦷',
    carwash: 'عربيتك مكسوفة تنزل الشارع كده.. نغسلها؟ 🚗', pitch: 'الملعب فاضي.. لم العشرة بقى ⚽', restaurant: 'بطنك بتسأل: هنخرج إمتى؟ 🍽️',
    beauty: 'وقت دلعك جه ✨', health: 'صحتك أولى.. نحجز كشف؟', cars: 'عربيتك محتاجة شوية دلع 🚗', home: 'البيت بيقولك: عايز صنايعي 🔧', food: 'جعنا.. قصدي جعت؟ 🍽️',
    fun: 'الصحاب مستنيين.. فاضل ميعاد 🎮', events: 'فيه مناسبة جاية؟ احجز بدري 🎉', travel: 'الشنطة زهقت من الدولاب 🧳', services: 'وحشتنا.. نحجز تاني؟'
  },
  en: {
    barber: 'Your hair called. It misses the scissors ✂️', salon: 'Your mirror is asking for a glow-up 💅', clinic: 'Your health says: remember me? 🩺', dentist: 'Tooth being quiet? Check in before it speaks up 🦷',
    carwash: 'Your car is too shy to go out like that 🚗', pitch: 'The pitch is lonely. Round up the squad ⚽', restaurant: 'Your stomach wants to know: when are we going out? 🍽️',
    beauty: "It's pamper o'clock ✨", health: 'Health first. Book a check-up?', cars: 'Your ride could use some love 🚗', home: 'Your house says: call a pro 🔧', food: "We're hungry. I mean, you are? 🍽️",
    fun: 'The gang is waiting. Just need a time 🎮', events: 'Big day coming? Book early 🎉', travel: 'Your suitcase is bored in the closet 🧳', services: 'We miss you. Round two?'
  }
};
const joke = s => (JOKES[lang] && (JOKES[lang][s.type] || JOKES[lang][typeOf(s).group])) || t('Time for your next visit');
