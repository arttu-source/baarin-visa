// The seven parody bartenders, one per weekday (index = Date#getDay()).
export type ReactionKey = "silent" | "refuse" | "wrong" | "vesi" | "mieto" | "keski" | "vahva" | "pirtu";

export interface BartenderLook {
  skin: string;
  coat: string;
  /** Sleeve colour when it differs from the coat (a vest). */
  sleeve?: string;
  shirt?: string;
  stripes?: [string, string];
  hair: string;
  hairStyle: "short" | "big" | "messy";
  hat?: { kind: "cap" | "beanie" | "headband"; color: string };
  glasses?: "sun" | "round";
  mustache?: string;
  neck?: { kind: "tie" | "chain" | "scarf" | "collar" | "bowtie"; color: string };
}

export interface Bartender {
  day: number;
  id: string;
  name: string;
  tagline: string;
  greeting: string;
  look: BartenderLook;
  lines: Record<ReactionKey, string[]>;
}

export const BARTENDERS: Bartender[] = [
  {
    day: 0,
    id: "ohjaaja",
    name: "Kaurismäkeläinen ohjaaja",
    tagline: "Musta takki, vähän sanoja, paljon melankoliaa.",
    greeting: "Istu. Elämä on lyhyt ja kurja, mutta tiski on pitkä.",
    look: {
      skin: "#d8b08c",
      coat: "#17171a",
      shirt: "#e6e0d2",
      hair: "#2a2420",
      hairStyle: "messy",
      neck: { kind: "collar", color: "#111114" },
    },
    lines: {
      silent: [
        "Hiljaisuus. Parasta dialogia, mitä olen tänään kuullut.",
        "Et sanonut mitään. Niin teen minäkin yleensä.",
      ],
      refuse: [
        "Tuota ei tunneta. Yritä uudelleen, aikaa on vielä.",
        "Ei. En tarjoa mitään tuollaiselle. Sano jotain oikeaa.",
      ],
      wrong: [
        "Väärin. Niin kuin useimmat asiat tässä maassa.",
        "Tuota ei ole käsikirjoituksessa. Vettä.",
      ],
      vesi: [
        "Sen tietää jokainen. Vettä, niin kuin sateessa.",
        "Tavallinen vastaus tavalliselle ihmiselle. Vettä.",
      ],
      mieto: ["Kelpaa. Ei kukaan odottanutkaan ihmeitä.", "Vähän toivoa lasissa. Ei liikaa."],
      keski: [
        "Tuossa oli jo vähän valoa. Sammutan sen tällä.",
        "Hyvä. Juo hitaasti, ilta on pitkä ja pimeä.",
      ],
      vahva: ["Harvinaista. Kuin onni satamassa.", "Kova vastaus. Tämä polttaa niin kuin muistot."],
      pirtu: [
        "Tuota en ole kuullut vuosikymmeniin. Pirtua tiskin alta.",
        "Niin harvinaista, että melkein hymyilin. Melkein.",
      ],
    },
  },
  {
    day: 1,
    id: "rallikuski",
    name: "90-luvun rallikuski",
    tagline: "Lippis, aurinkolasit ja rallienglanti.",
    greeting: "Welcome tu baari! Täällä mennään full gas, mutta tiskillä istutaan.",
    look: {
      skin: "#e0ad86",
      coat: "#c8202a",
      shirt: "#f4f1e8",
      stripes: ["#f4f1e8", "#1d4fa0"],
      hair: "#b98a4a",
      hairStyle: "short",
      hat: { kind: "cap", color: "#1d4fa0" },
      glasses: "sun",
      mustache: "#8a6a3a",
    },
    lines: {
      silent: [
        "No answer? Engine ei startannut ollenkaan.",
        "Aika loppui. In rally, jos epäröi, on jo ojassa.",
      ],
      refuse: [
        "Hä? Tuota ei ole pacenotesissa. Try again!",
        "No no no, tää ei oo mikään vastaus. Uusiks vaan!",
      ],
      wrong: [
        "Tää meni nyt vähän niinku metsään. Water for you.",
        "Wrong pacenote! Vettä ja uusi yritys.",
      ],
      vesi: [
        "Too easy. Tuon tietää jopa kartanlukija. Vettä.",
        "Safe driving, zero risk. Water only.",
      ],
      mieto: [
        "Ihan okei split time. Jotain mietoa.",
        "Not bad, mutta kaasua saisi painaa enemmän.",
      ],
      keski: [
        "Now we are talking! Hyvä linja mutkaan.",
        "Good speed! Tää oli jo kolmosvaihteen vastaus.",
      ],
      vahva: [
        "Maximum attack! Tuosta saa jo kirkasta.",
        "Tää oli big moment! Kova vastaus, kova juoma.",
      ],
      pirtu: [
        "Full gas, flat out, pohja lattiassa! Pirtua podium-miehelle.",
        "Mamma mia mikä vastaus. Tämä on world championship -tavaraa.",
      ],
    },
  },
  {
    day: 2,
    id: "runopoika",
    name: "Kallion runopoika",
    tagline: "Pipo, pyöreät lasit ja suuria tunteita.",
    greeting: "Oi, astuit sisään kuin säe, jota en ole vielä kirjoittanut.",
    look: {
      skin: "#e6c0a0",
      coat: "#5b6b4a",
      shirt: "#2b2b2e",
      hair: "#6b4a2e",
      hairStyle: "short",
      hat: { kind: "beanie", color: "#b5532a" },
      glasses: "round",
      neck: { kind: "scarf", color: "#c9a23f" },
    },
    lines: {
      silent: [
        "Hiljaisuutesi oli päivän kaunein runo. Silti vain vettä.",
        "Sanaton. Ymmärrän. Minäkin jätin gradun kesken.",
      ],
      refuse: [
        "En tunne tuota säettä. Kirjoita uudestaan, rakas.",
        "Tuo ei ole sana, jonka voisin ammentaa lasiin. Yritä taas.",
      ],
      wrong: [
        "Väärin, mutta rohkeasti väärin. Vettä, kyynelten sisarta.",
        "Ei osunut. Maailma ei ole valmis sinulle. Eikä tämä lista.",
      ],
      vesi: ["Niin valtavirtaa, että sattuu. Vettä.", "Tuon olisi sanonut kuka tahansa Töölöstä."],
      mieto: [
        "Aavistus omaperäisyyttä. Kuin kauramaito kahvissa.",
        "Ihan kiva. Se on pahinta, mitä voin sanoa.",
      ],
      keski: ["Tuossa värähti jotain. Kirjoitan siitä zinen.", "Kaunis vastaus. Melkein underground."],
      vahva: [
        "Oi! Tuo vastaus löi kuin marraskuinen ratikka.",
        "Harvinaista ja haurasta. Juo tämä ennen kuin se muuttuu mainstreamiksi.",
      ],
      pirtu: [
        "Kukaan ei tunne tuota. Rakastan sitä. Pirtua, vuodata se sieluusi.",
        "Niin obskuuria, että itkin vähän. Tässä puhdasta tuskaa lasissa.",
      ],
    },
  },
  {
    day: 3,
    id: "iskelmatahti",
    name: "Vanha iskelmätähti",
    tagline: "Samettitakki ja muistoja paremmilta vuosikymmeniltä.",
    greeting: "Tervetuloa, kulta. Vuonna -78 tämä paikka oli täynnä, ja kaikki lauloivat mukana.",
    look: {
      skin: "#dba77c",
      coat: "#6a1f4a",
      shirt: "#f0e2c0",
      hair: "#d8cfc0",
      hairStyle: "big",
      neck: { kind: "bowtie", color: "#c9a23f" },
    },
    lines: {
      silent: [
        "Hiljaista kuin lavatansseissa nykyään.",
        "Et sanonut mitään. Niin teki levy-yhtiökin vuonna -84.",
      ],
      refuse: [
        "Ei kulta, tuota ei löydy repertuaarista. Laula uudestaan.",
        "En tunne tuota kappaletta. Kokeile toista.",
      ],
      wrong: ["Ei mennyt nuotilleen, kultaseni. Vettä.", "Väärä sävellaji. Otetaan vettä ja uusi alku."],
      vesi: [
        "Tuo on kuin listaykkönen: kaikki tuntevat sen. Vettä.",
        "Ikivihreä vastaus. Vähän liiankin.",
      ],
      mieto: ["Ihan mukava B-puoli. Tässä jotain kevyttä.", "Sievä vastaus. Tulee mieleen kesäkiertue -81."],
      keski: ["Oi, tuossa oli jo tunnetta. Malja sille.", "Hieno valinta. Tuollaisia ei enää tehdä."],
      vahva: [
        "Tuo vei minut takaisin Tangomarkkinoille. Kirkasta sille.",
        "Harvinainen helmi! Melkein kuin kolmas levyni.",
      ],
      pirtu: [
        "Tuota ei ole kuultu sitten viimeisen keikkabussin. Pirtua, kulta.",
        "Niin harvinainen, että se pitäisi julkaista vinyylinä.",
      ],
    },
  },
  {
    day: 4,
    id: "makihyppaaja",
    name: "Ex-mäkihyppääjä",
    tagline: "Retrovillapaita ja lyhyet lauseet.",
    greeting: "Terve. Ylhäältä kaikki näyttää pieneltä. Tiskin takaa ei.",
    look: {
      skin: "#e2b08a",
      coat: "#1f4f8f",
      stripes: ["#f4f1e8", "#c8202a"],
      hair: "#c9a05a",
      hairStyle: "short",
      hat: { kind: "headband", color: "#f4f1e8" },
      mustache: "#b08a4a",
    },
    lines: {
      silent: ["Jäit puomille istumaan.", "Ei lähtenyt. Tuuli oli varmaan takana."],
      refuse: [
        "Ei kelpaa. Takaisin hyppytorniin, uusi yritys.",
        "Hylätty hyppy. Yritä uudelleen.",
      ],
      wrong: ["Kaatui alastuloon. Vettä.", "Se on fifty-sixty. Nyt ei osunut."],
      vesi: ["Normaalimäen vastaus. Vettä.", "K-pisteelle ei riitä. Vesi on."],
      mieto: ["Ihan siisti hyppy. Ei pitkä.", "Kelpaa karsintaan."],
      keski: ["Hyvä ponnistus. Telemark vielä puuttuu.", "Kantoi pitkälle. Tästä saa jo jotain."],
      vahva: ["Mäkiennätysvauhtia. Kirkasta.", "Tuo lensi. Tuomarit antaa yhdeksäntoista ja puoli."],
      pirtu: [
        "Yli tasamaalle. Pirtua, ja hengissä selvittiin.",
        "Tuommoista ei hypätä kuin kerran. Elämä on laiffii.",
      ],
    },
  },
  {
    day: 5,
    id: "keisari",
    name: "Kyläkaupan keisari",
    tagline: "Kultaketju, räikeä liivi ja loputon tarjousmeininki.",
    greeting: "Tervetuloa, tervetuloa! Tänään on tarjouksia niin, että heikompaa hirvittää!",
    look: {
      skin: "#e8b48a",
      coat: "#e03a9a",
      sleeve: "#f5d21f",
      shirt: "#f5d21f",
      hair: "#e8cf7a",
      hairStyle: "big",
      neck: { kind: "chain", color: "#f0c63a" },
    },
    lines: {
      silent: [
        "Ei vastausta? Ei se mitään, tyhjästäkin on tehty miljoonia!",
        "Hiljaista! Laitetaan tähän vettä ja ilotulitus!",
      ],
      refuse: [
        "Eipä löydy hyllyltä! Kokeile jotain muuta, kello käy!",
        "Tuota ei myydä täällä. Uusi tarjous, kiitos!",
      ],
      wrong: [
        "Väärin meni, mutta asenne on timanttia! Vettä kaupan päälle!",
        "Ei osunut, mutta ei tämä mikään konkurssi ole!",
      ],
      vesi: ["Perusvastaus, perustarjous! Vettä, ilmaiseksi!", "Tuon tietää koko kylä! Vettä ja ämpäri mukaan!"],
      mieto: ["Hyvä hyvä! Tästä lähtee päivän tarjous!", "Ihan kelpo kauppa! Laitetaan pientä palanpainiketta!"],
      keski: ["Nyt on meininkiä! Tästä tulee kultainen ilta!", "Loistava! Tuolla vastauksella pääsee jo VIP-puolelle!"],
      vahva: ["Huhhuh mikä vastaus! Kirkasta ja yksisarvinen pihalle!", "Ihan mieletön! Tämä on viiden tähden tavaraa!"],
      pirtu: [
        "USKOMATONTA! Kultaa, timantteja ja pirtua tälle sankarille!",
        "Nyt lähti! Tämmöistä ei saa edes miljoonalla!",
      ],
    },
  },
  {
    day: 6,
    id: "uutisankkuri",
    name: "Ylen uutisankkuri",
    tagline: "Puku, solmio ja virallinen lähetysääni.",
    greeting: "Hyvää iltaa. Tämä on pääuutislähetys baaritiskiltä. Illan aiheena: te.",
    look: {
      skin: "#e0b08c",
      coat: "#1e2a44",
      shirt: "#f4f4f0",
      hair: "#4a3a2e",
      hairStyle: "short",
      neck: { kind: "tie", color: "#a8322d" },
    },
    lines: {
      silent: [
        "Vastausta ei saatu lähetysaikaan mennessä.",
        "Yhteys asiakkaaseen katkesi. Palaamme asiaan veden merkeissä.",
      ],
      refuse: [
        "Vastausta ei tunnisteta. Pyydämme tarkentamaan.",
        "Tieto ei vahvistunut. Yrittäkää uudelleen.",
      ],
      wrong: [
        "Tiedot eivät pidä paikkaansa. Oikaisu: vettä.",
        "Vastaus ei saanut vahvistusta lähteiltämme. Tarjolla vettä.",
      ],
      vesi: ["Tieto on laajasti tiedossa. Tarjoillaan vettä.", "Ei uutisarvoa. Vettä."],
      mieto: [
        "Kohtalainen uutinen. Sijoittuisi lähetyksen loppupäähän.",
        "Vastaus hyväksytään. Juoma on mietoa, kuten tunnelmakin.",
      ],
      keski: [
        "Kiinnostava käänne. Asiantuntijat pitävät vastausta hyvänä.",
        "Vastaus ylittää uutiskynnyksen. Sanoisin kippis, jos saisin.",
      ],
      vahva: [
        "Merkittävä vastaus. Keskeytämme lähetyksen tarjoillaksemme kirkasta.",
        "Poikkeuksellista. Tästä tehdään huomenna taustajuttu.",
      ],
      pirtu: [
        "Ylimääräinen uutislähetys: asiakas tiesi jotain, mitä kukaan ei tiennyt. Pirtua.",
        "Historiallinen vastaus. Sää: sumuista, paikoin erittäin sumuista.",
      ],
    },
  },
];

export function bartenderForDay(day: number): Bartender {
  const found = BARTENDERS[((Math.trunc(day) % 7) + 7) % 7];
  if (!found) throw new Error(`No bartender for day ${day}`);
  return found;
}
