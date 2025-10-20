L’application mobile fonctionne sur Android et iOS.
Elle permet de :

- sélectionner une vidéo à signer ;
- sélectionner la vidéo de signature ;
- sélectionner la photo de profil ;
- entrer le nom.

Ensuite, grâce au plugin FFmpeg, nous exécutons des commandes pour encoder les deux vidéos (vidéo à signer et vidéo de signature) avec les mêmes paramètres d’encodage (codec, fps, c:v, etc.), afin d’assurer une parfaite compatibilité lors de la fusion.
Les deux vidéos sont ensuite fusionnées pour obtenir, en sortie, une seule vidéo dont les dernières secondes affichent la signature avec la photo de profil circulaire et centrée, ainsi que le nom (le retour à la ligne est géré si le nom est trop long).
La vidéo peut être téléchargée dans la galerie en cliquant sur le bouton Télécharger.

Plugins utilisés :

- ffmpeg ;
- file ;
- mediascanner ;
- permissions ;
- file transfer.
