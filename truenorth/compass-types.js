/* Compass types for True North.
   Marius can edit the wording here. Slots, filled on the device:
   {crossroads}  their crossroads, or a gentle stand-in
   {move}        their one big move, or a gentle stand-in
   {values}      a short line drawn from the needs they named
   Keep the tone encouraging. These are reflections, not a diagnosis. */

export const COMPASS_TYPES = {
  "steady-harbour": {
    id: "steady-harbour",
    name: "The Steady Harbour",
    essence: "Enough safety to move, without mistaking stillness for being stuck.",
    map: "Your crossroads is {crossroads}. From the self, you read the chessboard before you rush it, and the mountaintop in view is {move}. The star is the purpose that would still be worth steering by once that peak is behind you.",
    mirror: "Your needs lean towards certainty: knowing what is coming, and feeling safe enough to begin. {values} The healthy shape of that is a harbour, not a locked room. Growth and contribution can leave from there."
  },
  "grounded-explorer": {
    id: "grounded-explorer",
    name: "The Grounded Explorer",
    essence: "A taste for new ground, held by enough steadiness to stay with it.",
    map: "The terrain in front of you is {crossroads}. Variety wants a change on the chessboard, and the peak you are drawn to climb is {move}. The star keeps that exploration from becoming motion with nowhere to arrive.",
    mirror: "Your needs lean towards variety: change, surprise and stimulation. {values} Held as an integrated whole, that appetite can breathe beside certainty. You are not required to abandon what steadies you in order to move."
  },
  "clear-signal": {
    id: "clear-signal",
    name: "The Clear Signal",
    essence: "A wish to matter, offered so that being seen also belongs.",
    map: "At {crossroads}, significance asks you to stand where you can be told apart. The chessboard is where that becomes a real move, and the mountaintop is {move}. The star is larger than recognition. It is what the signal is for.",
    mirror: "Your needs lean towards significance: the wish to feel that you matter. {values} Connection asks the other half, to belong as well as to stand apart. As an integrated whole, being seen can serve people rather than replace them."
  },
  "bridge-builder": {
    id: "bridge-builder",
    name: "The Bridge Builder",
    essence: "Closeness that does not ask you to disappear.",
    map: "Your crossroads, {crossroads}, runs through other people. On the chessboard you are already in relationship, and the peak you would climb is {move}. The star is the belonging that still leaves you a self to bring.",
    mirror: "Your needs lean towards love and connection: to be close, and to belong. {values} Significance is the pair of that need. A healthy bridge lets you stay near without losing the outline of who you are."
  },
  "patient-climber": {
    id: "patient-climber",
    name: "The Patient Climber",
    essence: "Becoming, taken one true step at a time.",
    map: "From where you stand, {crossroads} is a slope rather than a verdict. The chessboard changes as you learn it, and the mountaintop is {move}. The star is the person you are becoming, which no single summit finishes.",
    mirror: "Your needs lean towards growth: to expand and become. {values} Growth does not trade off against safety, recognition or belonging. It sits underneath them, and it can be patient."
  },
  "quiet-builder": {
    id: "quiet-builder",
    name: "The Quiet Builder",
    essence: "A life that gives beyond itself, without erasing the giver.",
    map: "The work in front of you begins at {crossroads}. Contribution takes shape on the chessboard as something other people can actually use, and the peak is {move}. The star is who that gift is for, after the building is done.",
    mirror: "Your needs lean towards contribution: giving beyond yourself. {values} That giving stays healthy when certainty, connection and your own becoming are allowed to breathe. Usefulness is not the same as disappearing."
  },
  "open-gate": {
    id: "open-gate",
    name: "The Open Gate",
    essence: "A leaving that is really a beginning, with the self still intact.",
    map: "You are at a gate: {crossroads}. The chessboard includes what you would step away from, and the mountaintop on the far side is {move}. The star is not the exit. It is the purpose that tells you the leaving is worth it.",
    mirror: "Safety, or the old certainty, is something you are moving away from, not a prize to clutch. {values} Courage here is an integrated whole: enough of yourself to go, and enough closeness and contribution that you do not go empty."
  },
  "middle-path": {
    id: "middle-path",
    name: "The Integrated Whole",
    essence: "A compass still forming, already holding the needs together.",
    map: "The landscape is quiet, and that is allowed. Your crossroads is {crossroads}. The chessboard, the mountaintop and the star can wait until {move} is a picture you can stand inside.",
    mirror: "No single need is shouting yet. {values} An integrated whole is where certainty and variety, and significance and connection, can breathe, with growth and contribution underneath. You do not have to force a type before the words are true."
  }
};
