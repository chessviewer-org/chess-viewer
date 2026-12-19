import { pairs, type PopeyeLanguageTables, words } from './tables';

export const DE: PopeyeLanguageTables = {
  begin: 'AnfangProblem',
  problemEnd: words(`EndeProblem WeiteresProblem`),
  twinEnd: words(`Zwilling NullStellung`),
  commands: words(
    `
    Bemerkung sForderung Autor Quelle Steine Bedingung Option Forderung
    Protokoll Titel LaTeX LaTeXSteine Auszeichnung PartieAnfangsStellung
    Forsyth
    `
  ),
  colours: words(`Weiss Schwarz Neutral TotalUnsichtbar`),
  attributes: words(
    `
    Koeniglich Kamikaze Paralysierend Chamaeleon Jigger Volage Beamtet
    HalbNeutral SprungbockFarbeWechselnd Proteisch Magisch Unschlagbar
    Patrouille Frischauf Bul Dob Anda AndaInvers AliceA AliceB
    `
  ),
  conditions: words(
    `
    Circe SpiegelCirce Madrasi Volage Hypervolage BichromesSchach
    MonochromesSchach Gitterschach KoeKo SchwarzerRandzueger
    WeisserRandzueger Leofamily ChinesischesSchach PatrouilleSchach
    PlatzwechselCirce Ohneschlag Immunschach SpiegelImmunschach
    KontaktGitter Imitator CavalierMajeur HaanerSchach ChamaeleonCirce
    CouscousCirce EquipollentsCirce FileCirce SchwarzerLaengstzueger
    SchwarzerKuerzestzueger WeisserLaengstzueger WeisserKuerzestzueger
    MagischeFelder Sentinelles TibetSchach DoppeltibetSchach DiagrammCirce
    Loch SchwarzerSchlagzwang WeisserSchlagzwang ReflektierendeKoenige
    TransmutierendeKoenige SchwarzerVerfolgungszueger
    WeisserVerfolgungszueger Duellantenschach CirceParrain OhneIUW
    SymmetrieCirce VogtlaenderSchach EinsteinSchach Bicolores NeuKoeko
    CirceClone AntiCirce SpiegelFileCirce AntipodenCirce SpiegelCirceclone
    AntiSpiegelCirce AntiDiagrammCirce AntiFileCirce AntiSymmetrieCirce
    AntiSpiegelFileCirce AntiAntipodenCirce AntiEquipollentsCirce
    FileImmunSchach DiagrammImmunSchach SpiegelFileImmunSchach
    SymmetrieImmunSchach AntipodenImmunSchach EquipollentsImmunSchach
    ReversesEinsteinSchach SuperCirce Degradierung NorskSjakk TraitorChess
    AndernachSchach WeissesZwangsfeld WeissesKonsequentesZwangsfeld
    SchwarzesZwangsfeld SchwarzesKonsequentesZwangsfeld ChamaeleonSchach
    BeamtenSchach GlasgowSchach AntiAndernachSchach FrischAufCirce
    VertikalesSpiegelCirce Isardam OhneSchach DiametralCirce UWnur RankCirce
    ExklusivSchach MarsCirce MarsSpiegelCirce PhantomSchach
    WeisserReflektierenderKoenig SchwarzerReflektierenderKoenig
    WeisserTransmutierenderKoenig SchwarzerTransmutierenderKoenig
    AntiEinsteinSchach SpiegelCouscousCirce SchwarzesKoeniglichesFeld
    WeissesKoeniglichesFeld BrunnerSchach PlusSchach AssassinCirce
    PatienceSchach RepublikanerSchach AusrottungsSchach ZentralSchach
    ActuatedRevolvingBoard MessignySchach Woozles BiWoozles Heffalumps
    BiHeffalumps UWFeldWeiss UWFeldSchwarz OhneWeissUW OhneSchwarzUW
    EiffelSchach SchwarzerUltraSchachZwang WeisserUltraSchachZwang
    ActuatedRevolvingCentre SchutzKoenige ZURZEITUNVERWENDET
    LinienChamaeleonSchach WeisserOhneSchlag SchwarzerOhneSchlag Aprilschach
    AlphabetischesSchach TurncoatCirce DoppelAgentenCirce AMU
    NurPartiesatzSteine MAFF OWU WeisseOszillierendeKoenige
    SchwarzeOszillierendeKoenige AntiKoenige AntiMarsCirce
    AntiMarsMalefiqueCirce AntiMarsAntipodeanCirce
    WeisserSuperTransmutierenderKoenig SchwarzerSuperTransmutierenderKoenig
    AntiSuperCirce UltraPatrouille TauschKoenige KoenigsDynastie SAT
    StrictSAT Take&MakeSchach SchwarzerSynchronZueger WeisserSynchronZueger
    SchwarzerAntiSynchronZueger WeisserAntiSynchronZueger Masand BGL
    SchwarzSchaecher Annanschach NormalBauern Elliuortap VaultingKings
    WeisserVaultingKing SchwarzerVaultingKing ProteischesSchach GenferSchach
    ChamaeleonVerfolgung AntiKoeko RochadeSchach Schlagschach Disparate
    Geisterschach Spukschach ProvokationSchach KaefigCirce Dummy Fussball
    KontraParrain KobulKoenige PlatzwechselRochade
    WeissesAlphabetischesSchach SchwarzesAlphabetischesSchach CirceTake&Make
    SuperDeckungen Wurmloecher MarinesSchach UltramarinesSchach NachHause
    AngesichtZuAngesicht RueckenAnRuecken WangeAnWange Chamaeleonsequenz
    AntiCloneCirce SnekSchach SnekZirkulaerSchach LetzterSchlag
    ArgentinischesSchach VerloreneSteine PartielleParalyse
    VertikaleSymmetrieCirce HorizontaleSymmetrieCirce
    VertikaleAntiSymmetrieCirce HorizontaleAntiSymmetrieCirce
    ImmuneVertikaleSymmetrie ImmuneHorizontaleSymmetrie LeseMajeste Rokagogo
    Breton Make&TakeSchach Punktspiegelung Nannaschach MasandVerallgemeinert
    Bolero BoleroInvers Influencer Rollentausch SchwarzerMaxDister
    SchwarzerMinDister WeisserMaxDister WeisserMinDister SerienSchlag
    DarkSide Leffie Pepo CASTSchach Bicaptures FuddledMen TransmissionMenace
    KraftTransfer MultiCaptures AntiDeckungen FrankfurtSchach Anda
    AndaInvers HalfInChess AllInChess MainlyInChess AliceSchach Immobilio
    PADSchach GefahrenCirce #C
    `
  ),
  extraConditions: words(`Laengstzueger UltraSchachZwang`),
  options: words(
    `
    Widerlegung Satzspiel WeissBeginnt Varianten Zugnummern StartZugnummer
    OhneWk Duplex OhneSk Drohung OhneDrohung Verfuehrung MaxLoesungen
    MaxFluchtFelder Suchen MehrereLoesungen KeineSymmetrie NichtTrivial
    HalteMattsetzendenStein EnPassant OhneBrett OhneKurzVarianten HalbDuplex
    NachSchluessel Intelligent MaxZeit KeineRochade Quodlibet
    StopNachKurzloesungen Pieps OhneGitter ZeichneGitter
    RochadenGegenseitigAusschliessend ZielIstEnde nichtpublizierteoption
    NullZuege BisZugnummer TrivialeFehlversucheUnterdruecken MattsIn1
    `
  ),
  twinnings: words(
    `
    versetze tausche Forderung SForderung hinzufuegen entferne ferner
    Drehung Bedingung Farbwechsel Spiegelung Verschiebung ersetze
    `
  ),
  variants: {
    circe: words(
      `
      RexInklusive RexExklusive Spiegel Assassin Diametral VertikalSpiegel
      Clone Chamaeleon Turncoat Couscous LetzterZug Equipollents Parrain
      ContraParrain Kaefig Reihe File Symmetrie VertikaleSymmetrie
      HorizontaleSymmetrie Diagramm Platzwechsel Antipoden Take&Make Super
      April Frischauf Calvet Cheylan Strikt Locker Vulkan Fallschirm Einstein
      ReversesEinstein NaechsterSchlag Schlagfeld
      `
    ),
    anticirce: words(`Calvet Cheylan`),
    lettered: words(`TypA TypB TypC TypD`),
    numbered: words(`Typ1 Typ2 Typ3`),
    sentinelles: words(
      `
      PionPropre PionAdvers PionNeutre MaximumSchwarz MaximumWeiss
      MaximumTotal ParaSentinelles Berolina
      `
    ),
    grid: words(
      `
      VertikalVerschieben HorizontalVerschieben DiagonalVerschieben Orthogonal
      Unregelmaessig GitterLinie
      `
    ),
    kobul: words(`Weiss Schwarz`),
    koeko: words(`Nachbar`),
    vaulting: words(`Transmutierende`),
    mummer: words(`exakt Ultra`),
    breton: words(`Advers Chromatisch PY`),
    cast: words(`Invers`),
    takeMake: words(`Absolut`)
  },
  walks: pairs(
    `
    K:K B:P D:Q S:S T:R L:B LE:LE MA:MA PA:PA VA:VA RO:RO G:G N:N Z:Z CA:CA
    GI:GI WF:RF BU:BU WE:WE AL:AL FE:FE DA:DA LI:LI NE:NE H:L BB:BP AM:AM
    KN:EM PR:PR GN:GN AN:AN EI:SQ WA:WA DR:DR KA:KA SS:SS UU:UU HA:HA EL:M
    AD:EA SP:SW ER:AR RL:RB KL:C NH:NH DU:DU CR:CR ZR:ZR GR:GR CH:CH ZH:ZH
    GH:GH DS:DS RS:BK EQ:EQ CT:CT BS:BS SB:SP TL:RL LL:BL SI:SI TR:TR ND:ND
    O:O RD:EH MO:MO TJ:RR LJ:BR AO:AO OA:OA TH:RH LH:BH EK:EK PF:BT PN:GT
    SK:SK CY:CY KG:CG RN:RN RH:RP OK:OK 37:37 G2:G2 G3:G3 16:16 24:24 35:35
    DG:DG KH:KH OR:OR 15:15 25:25 GL:GL HT:LR HL:LB HN:LN WR:WR FR:FR BI:BI
    ET:ET NA:NA TC:RM TA:RE TS:RW LC:BM LA:BE LS:BW RA:RA SO:SO MG:MG 36:36
    NL:NL ML:ML MM:MM F:F DE:DO HE:RT BO:BO QE:QE QF:QF OD:QQ B1:B1 B2:B2
    B3:B3 CB:CP RP:RK RB:PP LR:LS ZE:ZE NR:BN S2:S2 S4:S4 S1:S1 S3:S3 QN:QN
    DT:DK DL:DB NO:NO UH:TH BH:LH GU:GE GB:GF LK:KL KO:KO SH:KP SC:SH GY:GY
    MS:MS PO:PO MB:MP MC:MH ST:ST SE:SE FA:FA LO:LO SA:SA AH:AH OH:OH HK:HC
    AE:EE AQ:EN SR:SC
    `
  )
};
