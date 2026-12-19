import { pairs, type PopeyeLanguageTables, words } from './tables';

export const FR: PopeyeLanguageTables = {
  begin: 'DebutProbleme',
  problemEnd: words(`FinProbleme asuivre`),
  twinEnd: words(`jumeau zeroposition`),
  commands: words(
    `
    remarque senonce auteur source pieces condition option enonce protocol
    titre LaTeX PiecesLaTeX prix PositionInitialePartie Forsyth
    `
  ),
  colours: words(`Blanc Noir Neutre TotalInvisible`),
  attributes: words(
    `
    Royale Kamikaze Paralysante Cameleon Jigger Volage Fonctionnaire
    DemiNeutre CouleurEchangeantSautoir Protee Magique Imprenable Patrouille
    Frischauf Bul Dob Anda AndaInverse AliceA AliceB
    `
  ),
  conditions: words(
    `
    Circe CirceMalefique Madrasi Volage Hypervolage Bichromatique
    Monochromatique Grille Koeko NoirBordCoup BlancBordCoup Leofamily
    Chinoises Patrouille CirceEchange SansPrises Immun ImmunMalefique
    ContactGrille Imitator CavalierMajeur Haan CirceCameleon CirceCouscous
    CirceEquipollents FileCirce NoirMaximum NoirMinimum BlancMaximum
    BlancMinimum CaseMagique Sentinelles Tibet DoubleTibet CirceDiagramme
    Trou NoirPriseForce BlancPriseForce RoisReflecteurs RoisTransmutes
    NoirPoursuite BlancPoursuite Duelliste CirceParrain SansIProm
    CirceSymetrique EchecsVogtlaender EchecsEinstein Bicolores KoekoNouveaux
    CirceClone AntiCirce FileCirceMalefique CirceAntipoden
    CirceCloneMalefique AntiCirceMalefique AntiCirceDiagramme AntiFileCirce
    AntiCirceSymetrique AntiFileCirceMalefique AntiCirceAntipoden
    AntiCirceEquipollents ImmunFile ImmunDiagramme ImmunFileMalefique
    ImmunSymmetrique ImmunAntipoden ImmunEquipollents ReversEchecsEinstein
    SuperCirce Degradierung NorskSjakk EchecsTraitor EchecsAndernach
    BlancCaseForce BlancCaseForceConsequent NoirCaseForce
    NoirCaseForceConsequent EchecsCameleon EchecsFonctionnaire EchecsGlasgow
    EchecsAntiAndernach FrischAufCirce CirceMalefiqueVerticale Isardam
    SansEchecs CirceDiametrale PromSeul RankCirce EchecsExclusif MarsCirce
    MarsCirceMalefique EchecsPhantom BlancRoiReflecteur NoirRoiReflecteur
    BlancRoiTransmute NoirRoiTransmute EchecsAntiEinstein
    CirceCouscousMalefique NoirCaseRoyal BlancCaseRoyal EchecsBrunner
    EchecsPlus CirceAssassin EchecsPatience EchecsRepublicains
    EchecsExtinction EchecsCentral ActuatedRevolvingBoard EchecsMessigny
    Woozles BiWoozles Heffalumps BiHeffalumps BlancCasePromotion
    NoirCasePromotion SansBlancPromotion SansNoirPromotion EchecsEiffel
    NoirUltraSchachZwang BlancUltraSchachZwang ActuatedRevolvingCentre
    ShieldedKings NONUTILISEACTUELLEMENT EchecsCameleonLigne BlancSansPrises
    NoirSansPrises EchecsAvril EchecsAlphabetiques CirceTurncoats
    CirceDoubleAgents AMU SingleBox MAFF OWU BlancRoisOscillant
    NoirRoisOscillant AntiRois AntiMarsCirce AntiMarsMalefiqueCirce
    AntiMarsAntipodeanCirce BlancSuperRoiTransmute NoirSuperRoiTransmute
    AntiSuperCirce UltraPatrouille RoisEchanges DynastieRoyale SAT StrictSAT
    Take&MakeEchecs NoirSynchronCoup BlancSynchronCoup NoirAntiSynchronCoup
    BlancAntiSynchronCoup Masand BGL NoirEchecs AnnanEchecs PionNormale
    Elliuortap VaultingKings BlancVaultingKing NoirVaultingKing EchecsProtee
    EchecsGeneve CameleonPoursuite AntiKoeko EchecsRoque QuiPerdGagne
    Disparate EchecsGhost EchecsHantes EchecsProvacateurs CirceCage Dummy
    Football ContraParrain RoisKobul EchangeRoque BlancEchecsAlphabetiques
    NoirEchecsAlphabetiques CirceTake&Make Supergardes TrousDeVer
    EchecsMarins EchecsUltramarins Retour FaceAFace DosADos JoueAJoue
    CameleonSequence AntiCloneCirce EchecsSnek EchecsSnekCirculaires
    DernierePrise EchecsArgentins PiecesPerdues ParalysePartielle
    CirceSymetriqueVerticale CirceSymetriqueHorizontale
    AntiCirceSymetriqueVerticale AntiCirceSymetriqueHorizontale
    ImmuneSymetriqueVerticale ImmuneSymetriqueHorizontale LeseMajeste
    Rokagogo Breton Make&TakeEchecs ReflexionCentrale AnnanEchecs
    MasandGeneralise Bolero BoleroInverse Influenceur EchangeRole
    NoirMaxDister NoirMinDister BlancMaxDister BlancMinDister SerieCapture
    DarkSide Leffie Pepo CASTEchecs Bicaptures FuddledMen TransmissionMenace
    TransfertPouvoir MultiCaptures Antigardes Francfort Anda AndaInverse
    HalfInChess AllInChess MainlyInChess Alice Immobilio PADechecs
    CirceDanger #C
    `
  ),
  extraConditions: words(`Maximum UltraSchachZwang`),
  options: words(
    `
    Defense Apparent ApparentSeul Variantes Trace Enroute SansRB Duplex
    SansRN Menace SansMenace Essais MaxSolutions MaxCasesFuites Search
    MultiSolutions NonSymetrique NonTrivial RetiensPieceMatante EnPassant
    SansEchiquier SansVariantesCourtes DemiDuplex ApresCle Intelligent
    MaxTemps SansRoquer Quodlibet FinApresSolutionsCourtes Bip SansGrille
    AjouteGrille RoquesMutuellementExclusifs ButEstFin optionnonpubliee
    CoupsVides JusquAuCoup TrivialEssaiSupprimer MatsEn1
    `
  ),
  twinnings: words(
    `
    deplacement echange enonce senonce ajoute ote enplus rotation condition
    CouleurEchange miroir translation remplace
    `
  ),
  variants: {
    circe: words(
      `
      RexInclusif RexExclusif Malefique Assassin Diametral MalefiqueVerticale
      Clone Chameleon Turncoats Couscous CoupDernier Equipollents Parrain
      ContraParrain Cage Rangee Colonne Symetrie VerticaleSymetrique
      HorizontaleSymetrique Diagramme Echange Antipodes Take&Make Super Avril
      Frischauf Calvet Cheylan Stricte Relache Volcanique Parachute Einstein
      ReversEinstein PriseProchaine CaseDePrise
      `
    ),
    anticirce: words(`Calvet Cheylan`),
    lettered: words(`TypeA TypeB TypeC TypeD`),
    numbered: words(`Type1 Type2 Type3`),
    sentinelles: words(
      `
      PionPropre PionAdvers PionNeutre MaximumNoir MaximumBlanc MaximumTotal
      ParaSentinelles Berolina
      `
    ),
    grid: words(
      `
      VerticalDecalage HorizontalDecalage DiagonalDecalage Orthogonale
      Irreguliere LigneGrille
      `
    ),
    kobul: words(`Blancs Noirs`),
    koeko: words(`Voisin`),
    vaulting: words(`Transmute`),
    mummer: words(`exact ultra`),
    breton: words(`Adverse Chromatique PY`),
    cast: words(`Invverse`),
    takeMake: words(`Absolu`)
  },
  walks: pairs(
    `
    R:K P:P D:Q C:S T:R F:B LE:LE MA:MA PA:PA VA:VA RO:RO S:G N:N Z:Z CH:CA
    GI:GI CC:RF BU:BU VI:WE AL:AL FE:FE DA:DA LI:LI EQ:NE L:L PB:BP AM:AM
    IM:EM PR:PR G:GN AN:AN EC:SQ V:WA DR:DR KA:KA CS:SS UU:UU HA:HA E:M
    AI:EA M:SW AR:AR FR:RB CA:C SN:NH PI:DU CN:CR ZN:ZR GN:GR SC:CH SZ:ZH
    SG:GH CD:DS CR:BK EA:EQ CT:CT BS:BS SP:SP TL:RL FL:BL SI:SI TR:TR NE:ND
    O:O EH:EH MO:MO TC:RR FC:BR AO:AO OA:OA ST:RH SF:BH RE:EK BT:BT GT:GT
    SK:SK CY:CY SA:CG RL:RN RS:RP OK:OK 37:37 S2:G2 S3:G3 16:16 24:24 35:35
    DS:DG SR:KH OR:OR 15:15 25:25 GL:GL LT:LR LF:LB LN:LN VS:WR FS:FR BI:BI
    EL:ET NA:NA ET:RM AT:RE MT:RW EF:BM AF:BE MF:BW RA:RA SO:SO MG:MG 36:36
    NL:NL ML:ML MM:MM A:F DN:DO LA:RT BO:BO QA:QE QF:QF QQ:QQ B1:B1 B2:B2
    B3:B3 PC:CP CL:RK PV:PP LR:LS ZE:ZE NR:BN N2:S2 N4:S4 N1:S1 N3:S3 QN:QN
    DT:DK DF:DB NO:NO SB:TH SE:LH SM:GE SU:GF KL:KL KO:KO SV:KP BA:SH GY:GY
    CM:MS PO:PO PM:MP BM:MH EP:ST DG:SE FA:FA LO:LO SL:SA AS:AH OS:OH HC:HC
    AE:EE AQ:EN SS:SC
    `
  )
};
