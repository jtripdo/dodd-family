// Daily verses, King James Version (public domain). One shows each day, in order.
export const VERSES = [
  ['But as for me and my house, we will serve the LORD.', 'Joshua 24:15'],
  ['Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.', 'Proverbs 3:5-6'],
  ['This is the day which the LORD hath made; we will rejoice and be glad in it.', 'Psalm 118:24'],
  ['And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ\'s sake hath forgiven you.', 'Ephesians 4:32'],
  ['I can do all things through Christ which strengtheneth me.', 'Philippians 4:13'],
  ['God is our refuge and strength, a very present help in trouble.', 'Psalm 46:1'],
  ['For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.', 'John 3:16'],
  ['Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.', 'Isaiah 41:10'],
  ['And we know that all things work together for good to them that love God, to them who are the called according to his purpose.', 'Romans 8:28'],
  ['Come unto me, all ye that labour and are heavy laden, and I will give you rest.', 'Matthew 11:28'],
  ['And now abideth faith, hope, charity, these three; but the greatest of these is charity.', '1 Corinthians 13:13'],
  ['The LORD is my shepherd; I shall not want.', 'Psalm 23:1'],
  ['Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', 'Joshua 1:9'],
  ['Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.', 'Philippians 4:6'],
  ['Thy word is a lamp unto my feet, and a light unto my path.', 'Psalm 119:105'],
  ['Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.', 'Matthew 5:16'],
  ['It is of the LORD\'s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.', 'Lamentations 3:22-23'],
  ['He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?', 'Micah 6:8'],
  ['And let us not be weary in well doing: for in due season we shall reap, if we faint not.', 'Galatians 6:9'],
  ['Behold, how good and how pleasant it is for brethren to dwell together in unity!', 'Psalm 133:1'],
  ['We love him, because he first loved us.', '1 John 4:19'],
  ['Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.', '1 Thessalonians 5:16-18'],
  ['Delight thyself also in the LORD; and he shall give thee the desires of thine heart.', 'Psalm 37:4'],
  ['But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.', 'Isaiah 40:31'],
  ['Jesus Christ the same yesterday, and to day, and for ever.', 'Hebrews 13:8'],
  ['Every good gift and every perfect gift is from above, and cometh down from the Father of lights, with whom is no variableness, neither shadow of turning.', 'James 1:17'],
  ['For unto you is born this day in the city of David a Saviour, which is Christ the Lord.', 'Luke 2:11'],
  ['A friend loveth at all times, and a brother is born for adversity.', 'Proverbs 17:17'],
  ['The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?', 'Psalm 27:1'],
  ['But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.', 'Matthew 6:33'],
  ['For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.', '2 Timothy 1:7'],
  ['Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.', 'Romans 15:13'],
  ['The LORD bless thee, and keep thee: The LORD make his face shine upon thee, and be gracious unto thee: The LORD lift up his countenance upon thee, and give thee peace.', 'Numbers 6:24-26'],
  ['O taste and see that the LORD is good: blessed is the man that trusteth in him.', 'Psalm 34:8'],
  ['A new commandment I give unto you, That ye love one another; as I have loved you, that ye also love one another.', 'John 13:34'],
  ['Train up a child in the way he should go: and when he is old, he will not depart from it.', 'Proverbs 22:6'],
  ['Rejoicing in hope; patient in tribulation; continuing instant in prayer;', 'Romans 12:12'],
  ['And whatsoever ye do, do it heartily, as to the Lord, and not unto men;', 'Colossians 3:23']
];

export const PROMPTS = [
  'What\'s one way our family can live this out this week?',
  'Where did you see God at work today?',
  'Who could use some kindness from us this week?',
  'What are you thankful for today?',
  'What part of this verse stands out to you, and why?',
  'What\'s something we can pray about together?',
  'How would this verse change a hard day at school or work?'
];

export function dayIndex(d = new Date()) {
  const start = Date.UTC(2026, 0, 1);
  const now = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor((now - start) / 86400000);
}
export function verseFor(d) {
  const i = ((dayIndex(d) % VERSES.length) + VERSES.length) % VERSES.length;
  const p = ((dayIndex(d) % PROMPTS.length) + PROMPTS.length) % PROMPTS.length;
  return { text: VERSES[i][0], ref: VERSES[i][1] + ' (KJV)', prompt: PROMPTS[p] };
}
