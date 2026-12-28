// The six sights of Bab Rouah. No imports here: the menu of the page reads this file by itself, before the place is loaded.
// [id, u, d, y, u1, d1, r, name, text, up?]: the cat stands at (u, d) in the frame of the gate (u along the outer face to the south, d into the gate) and looks towards (u1, d1); y in metres, or 'FORE' / 'SILL' / 'GROUND' (whatever the ground is there); r: how near the caption shows; up: how far the gaze is raised, in radians
export const SPOTS = [
  ['way', .4, -18.5, 'FORE', .2, 0, 12,
    { en: 'Bab Rouah', fr: 'Bab Rouah', ar: 'باب الرواح' },
    { en: 'The great western gate of Almohad Rabat, built for the caliph Yaʿqub al-Mansur at the end of the 12th century. Three rings of carved stone turn round the door, one behind the other.', fr: 'La grande porte occidentale de la Rabat almohade, bâtie pour le calife Yacoub el-Mansour à la fin du XIIe siècle. Trois anneaux de pierre sculptée tournent autour de la porte, l’un derrière l’autre.', ar: 'الباب الغربي الكبير لرباط الموحدين، بُني للخليفة يعقوب المنصور في أواخر القرن الثاني عشر الميلادي. ثلاث حلقات من الحجر المنقوش تحيط بالمدخل، الواحدة خلف الأخرى.' }],
  ['carving', .9, -7.4, 'FORE', 3.1, 0, 5,
    { en: 'The carving', fr: 'La sculpture', ar: 'النقش' },
    { en: 'Waves, loops and leaves, cut into the stone of the wall itself. At its foot the smallest ring rolls up like a snake, and a shell sits in each upper corner.', fr: 'Vagues, boucles et feuilles, taillées dans la pierre même du mur. À son pied, le plus petit anneau s’enroule comme un serpent, et une coquille orne chaque angle du haut.', ar: 'أمواج وحلقات وأوراق منحوتة في حجر الجدار نفسه. وتلتف أصغر الحلقات عند قاعدتها كالأفعى، وفي كل زاوية علوية صدفة.' }, .64],
  ['shell', 1.3, 8.0, 'SILL', -1.6, 5.2, 4,
    { en: 'The shell dome', fr: 'La coupole en coquille', ar: 'القبة الصدفية' },
    { en: 'The first room lies under a dome shaped like a shell with sixteen ribs. The rooms are often used for exhibitions; here they are empty, and their heights are our guess.', fr: 'La première salle est couverte d’une coupole en forme de coquille à seize côtes. Les salles accueillent souvent des expositions ; elles sont vides ici, et leurs hauteurs sont supposées.', ar: 'تعلو القاعة الأولى قبة على شكل صدفة بستة عشر ضلعًا. كثيرًا ما تُقام في القاعات معارض، وهي هنا خالية، وارتفاعاتها تقديرية.' }, .95],
  ['court', -4.5, 14.7, 'SILL', -9.6, 13.1, 4,
    { en: 'Once open to the sky', fr: 'Jadis à ciel ouvert', ar: 'كانت مكشوفة للسماء' },
    { en: 'The way in turns four times at a right angle, through four rooms, so that nobody could rush the gate. This room had no roof when it was built, so that the defenders could throw things down on attackers. It was covered later; here it is open again.', fr: 'Le passage tourne quatre fois à angle droit, à travers quatre salles, pour que nul ne force la porte d’un élan. Cette salle n’avait pas de toit à l’origine : d’en haut, les défenseurs pouvaient jeter des projectiles sur les assaillants. Elle fut couverte plus tard ; ici, elle est de nouveau ouverte.', ar: 'ينعطف الممر أربع مرات بزاوية قائمة عبر أربع قاعات، حتى لا يُقتحم الباب دفعة واحدة. كانت هذه القاعة بلا سقف عند بنائها، ليتمكن المدافعون من رمي المهاجمين بالمقذوفات من الأعلى، ثم سُقّفت لاحقًا، وهي هنا مكشوفة من جديد.' }, .38],
  ['garden', -.4, 34, 'GROUND', 0, 23, 9,
    { en: 'The city side', fr: 'Côté ville', ar: 'جهة المدينة' },
    { en: 'The face towards the city is quieter: a horseshoe arch with one scalloped ring, and a band of stone net round it.', fr: 'La face tournée vers la ville est plus calme : un arc en fer à cheval, un seul anneau festonné et, autour, une bande de réseau de pierre.', ar: 'الواجهة المطلة على المدينة أهدأ: قوس على شكل حدوة فرس بحلقة مفصّصة واحدة، يحيط بها شريط من الشبكة الحجرية.' }, .3],
  ['arches', -51.28, -53.05, 'GROUND', -31.92, -18.05, 14,
    { en: 'The arches', fr: 'Les arches', ar: 'الأقواس' },
    { en: 'Four wide arches let the avenue through the old wall beside the gate. Beyond them rises the minaret of the As-Sunna mosque.', fr: 'Quatre larges arches laissent l’avenue traverser l’ancienne muraille à côté de la porte. Au-delà s’élève le minaret de la mosquée As-Sounna.', ar: 'يعبر الشارع السور القديم بجانب الباب عبر أربعة أقواس واسعة، ومن ورائها ترتفع صومعة مسجد السنة.' }],
];
