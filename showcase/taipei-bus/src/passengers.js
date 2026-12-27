// A commuter has a permanent likeness and wardrobe. The rows are the
// queues at the five pickup stops, in order of boarding. Model numbers
// are the PLATEAU rigs, face numbers are eye/nose/mouth landmark sets.
function look(model,face,dye,item,accent,tone) {
  return {model,face,dye,item,accent,tone}
}

export const queues=[
  [
    look(0,0), // shoulder bag and staff badge
    look(1,17,0x344c5c,'headphones',0xb8b7ab,0xb27a55),
    look(2,4,0x984953,'scarf',0x533144),
    look(3,2),
    look(4,8,0x64928b,'pendant',0x235f4e)
  ],[
    look(3,9,0x634439,'glasses',0x613925,0xa2704f),
    look(4,14,0xd09450,'beret',0x5c3930,0x9c6241),
    look(5,5,0x324a56,'scarf',0x344653),
    look(1,1)
  ],[
    look(2,16,0x356765,'glasses',0xab7a4c,0xb07b5f),
    look(6,3,0xa4573f,'cap',0x273a49),
    look(0,12,0x454b75,'scarf',0x9b6346)
  ],[
    look(6,11,0x3c6160,'headphones',0x293237),
    look(4,10,0x8c5571,'glasses',0x452331,0xbe855e),
    look(3,15,0x264557,'scarf',0x59292a,0xa56a4f),
    look(0,18,0x3d6357,'beret',0x382535)
  ],[
    look(4,6,0xa4b3c3,'scarf',0x365261),
    look(5,13,0x805a3b,'cap',0x55482f,0x955d41)
  ],[]
]
