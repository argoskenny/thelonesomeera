# Passenger models

Copyright (c) 2023 MLIT Japan. [MIT license](LICENSE.txt).

The seven adult meshes, armatures and base colors are from [Project PLATEAU SDK Toolkits for Unity, URP human samples](https://github.com/Project-PLATEAU/PLATEAU-SDK-Toolkits-for-Unity/tree/c28b7f50aa51079b62dd416ef8d0ba321c3c3927/Samples~/URP/Humans) at revision c28b7f50aa51079b62dd416ef8d0ba321c3c3927. The LOD0 meshes of Human_Female_01, Human_Female_02, Human_Male_01, Human_Male_02, Human_Male_03, Human_Senior_Female_01 and Human_Senior_Male_01 were exported to glTF using Blender, with the albedo maps embedded as JPEG. The poses, card reader contact and walking motion run in Three.js.


The additional albedo atlases `portraits.png`, `neighbours.png` and `xinyi.png` depict fictional adults. They were generated with OpenAI Image Generation for this demo. The game projects them onto the PLATEAU geometry by matching facial landmarks in bind space. The Xinyi atlas contains 12 fictional faces in a 3 by 4 grid. Its generation prompt is in `scripts/xinyi-portraits.txt` in the source package. Hair, clothing trim, accessories, hands, expression, gait and rider motion are created in the runtime.


## Walk cycles

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

The walk and slow walk use [subject 07, trials 01 and 04](https://mocap.cs.cmu.edu/search.php?motion=%25&subjectnumber=7).
The [BVH conversion by Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt)
is retargeted and sampled for this game. [CMU usage terms](https://mocap.cs.cmu.edu/)
permit inclusion in products and prohibit direct resale of the data.
