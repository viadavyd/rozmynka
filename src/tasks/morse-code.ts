/** Код Морзе: крапка «.», тире «-», між літерами пробіл. */
export type Code = string;

export interface Alphabet {
  readonly codes: ReadonlyMap<string, Code>;
  readonly words: readonly string[];
}

const table = (source: string): ReadonlyMap<string, Code> =>
  new Map(
    source
      .trim()
      .split(/\s*\n\s*|\s{2,}/)
      .map((entry) => entry.split(' ') as [string, Code]),
  );

const list = (source: string): readonly string[] => source.trim().split(/\s+/);

export const latin: Alphabet = {
  codes: table(`
    a .-    b -...  c -.-.  d -..   e .     f ..-.  g --.
    h ....  i ..    j .---  k -.-   l .-..  m --    n -.
    o ---   p .--.  q --.-  r .-.   s ...   t -     u ..-
    v ...-  w .--   x -..-  y -.--  z --..
  `),
  words: list(`
    apple bird boat book bread cake cat chair city cloud coat coin cold cook cup dance day deer
    desk dog door dream duck earth egg farm fire fish flag food fox frog game gate gift girl glass
    gold grass green hand hat heart hill home horse house ice jazz jump key king kite lake lamp
    leaf lemon light lion map milk moon mouse music name night nose oak ocean owl paper park pen
    piano queen quiz radio rain ring river road rock roof room rose salt sand sea ship sky snow
    song star stone sun table tea time train tree voice wave wind wolf yard zoo
  `),
};

/**
 * Українські коди за регламентом радіоаматорського зв'язку. Пластові коди інші для Г, Х, Ш і Щ.
 * Ї має власний код: у регламенті він той самий, що в І.
 */
export const ukrainian: Alphabet = {
  codes: table(`
    а .-    б -...  в .--   г --.   ґ --.   д -..   е .
    є ..-..  ж ...-
    з --..  и -.--  і ..    ї .---.
    й .---  к -.-   л .-..  м --    н -.    о ---   п .--.
    р .-.   с ...   т -     у ..-   ф ..-.  х ....  ц -.-.
    ч ---.  ш ----  щ --.-  ь -..-  ю ..--  я .-.-
  `),
  words: list(`
    аркуш банан берег бик борщ весна вечір вовк вода гора горіх гість город груша ґанок день дім
    добро дощ друг дуб жаба життя жито жук завод замок заєць зима зірка злива зуб їжак їжа казка
    калач кава каша квіт кіт клен книга коза козак колір коло кінь край крок кущ лев липа лис лист
    літо ліс майка мак мама масло мед миша міст море мороз мова нитка ніс ніч нога обід око олень
    осінь озеро парк перо песик пісня поле поїзд птах риба ріка рік рука ранок сад світ сир сіль
    слон сніг сова сон сонце стіл суп сюжет тато тінь трава туман учень хата хліб хмара хор цирк
    цукор чай час човен шафа школа шум щука щит юнак юшка ягода якір
  `),
};

/** Код слова або undefined, якщо якоїсь літери в абетці немає. */
export function encode(alphabet: Alphabet, text: string): Code | undefined {
  const letters = [...text].map((letter) => alphabet.codes.get(letter));
  return letters.length === 0 || letters.includes(undefined) ? undefined : letters.join(' ');
}
