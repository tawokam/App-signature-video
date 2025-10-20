let userName = document.getElementById('nomUser').value;
let fileName;
let targetPathPolice;
let dataDirectory = null;

document.addEventListener("deviceready", async function () {
    console.log("Cordova prêt !");


    if (window.cordova && cordova.file) {
        dataDirectory = cordova.file.dataDirectory;
    } else {
        console.error("cordova.file n'est pas disponible");
        return;
    }

    const permissions = cordova.plugins.permissions;

    const perms = [
        permissions.READ_MEDIA_VIDEO,
        permissions.WRITE_MEDIA_VIDEO
    ];


    // nombre de frames par seconde

    document.getElementById('videoPrincipal').addEventListener('change', handleIVideoPrincipalSelect);
    document.getElementById('signature').addEventListener('change', handleSignatureSelect);
    document.getElementById('imageInput').addEventListener('change', handleProfilSelect);
    document.getElementById('generateBtn').addEventListener('click', generateVideo);
    // document.getElementById('downloadBtn').addEventListener('click', downloadVideo);

});

let selectedPrincipalPath = null;
let selectedSignaturePath = null;
let selectedProfilPath = null;
let generatedVideoPath = null;

// Recuperation et sauvegarde de la vidéo principal
function handleIVideoPrincipalSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        document.getElementById('videoPreview').src = e.target.result;
        document.getElementById('videoPreview').style.display = 'block';
        document.getElementById('imagePlaceholder').style.display = 'none';
    };
    reader.readAsDataURL(file);

    // Sauvegarder le fichier dans le stockage de l'appareil
    saveFileToDevice(file, 'video').then(path => {
        selectedPrincipalPath = path;
        logMessage(`vidéo principal sauvegardée: ${path}`);
    });
}

// afficher les logs sur l'interface
function logMessage(message) {
    const logElement = document.getElementById('progressLog');
    const timestamp = new Date().toLocaleTimeString();
    logElement.innerHTML += `[${timestamp}] ${message}<br>`;
    logElement.scrollTop = logElement.scrollHeight;

    // Aussi dans la console
    console.log(message);
}

function getCleanPath(path) {
    return path.replace('file://', '');
}

// Fonction pour sauvegarder les données Base64 vers un fichier
function saveBase64ToDevice(base64Data, fileName) {
    return new Promise((resolve, reject) => {
        // Convertir Base64 en Blob
        const byteCharacters = atob(base64Data);
        const byteArrays = [];

        for (let offset = 0; offset < byteCharacters.length; offset += 512) {
            const slice = byteCharacters.slice(offset, offset + 512);
            const byteNumbers = new Array(slice.length);

            for (let i = 0; i < slice.length; i++) {
                byteNumbers[i] = slice.charCodeAt(i);
            }

            const byteArray = new Uint8Array(byteNumbers);
            byteArrays.push(byteArray);
        }

        const blob = new Blob(byteArrays, { type: 'image/jpeg' });

        // Sauvegarder le Blob
        window.resolveLocalFileSystemURL(dataDirectory, function (dir) {
            dir.getFile(fileName, { create: true }, function (fileEntry) {
                fileEntry.createWriter(function (fileWriter) {
                    fileWriter.onwriteend = function () {
                        resolve(fileEntry.toURL());
                    };
                    fileWriter.onerror = function (e) {
                        reject('Erreur sauvegarde base64: ' + e.toString());
                    };
                    fileWriter.write(blob);
                });
            });
        });
    });
    
}

// jouer la vidéo générée
function displayGeneratedVideo(videoPath) {
    window.resolveLocalFileSystemURL(videoPath, function (fileEntry) {
        console.log('✅ Fichier trouvé:', fileEntry);
        console.log('📁 FileEntry URL:', fileEntry.toURL());
        console.log('📁 FileEntry nativeURL:', fileEntry.nativeURL);

        const videoURL = fileEntry.toURL();  // <-- utiliser toURL()
        const videoPreview = document.getElementById('videoPreviewfinal');
        console.log('🎬 Setting video src to:', videoURL);
        videoPreview.src = videoURL;

        // Événements de debug pour la vidéo
        videoPreview.onloadeddata = function () {
            console.log('✅ Video loaded - Duration:', videoPreview.duration);
            console.log('✅ Video dimensions:', videoPreview.videoWidth, 'x', videoPreview.videoHeight);
        };

        videoPreview.onerror = function (e) {
            console.error('❌ Video error:', e);
            console.error('❌ Video error code:', videoPreview.error);
        };

        videoPreview.oncanplay = function () {
            console.log('🎯 Video can play');
            videoPreview.play().then(() => {
                console.log('▶️ Video playing');
            }).catch(e => {
                console.error('❌ Play failed:', e);
            });
        };


        document.getElementById('loading').style.display = 'none';
        document.getElementById('output').style.display = 'block';
        document.getElementById('generateBtn').disabled = false;

        logMessage('🎬 Vidéo prête à être lue');
    }, function (err) {
        console.error("Erreur résolution fichier :", err);
        logMessage("Erreur résolution fichier : " + err);
    });
}


// Récuperation et sauvegarde de la signature
function handleSignatureSelect(event) {
    const file = event.target.files[0];
    if (!file) return;


    // Sauvegarder le fichier dans le stockage de l'appareil
    saveFileToDevice(file, 'video').then(path => {
        selectedSignaturePath = path;
        logMessage(`Signature sauvegardé: ${path}`);
    });
}

// Recuperation de l'image, stockage, transformation en image circulaire et stockage
async function handleProfilSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        // Sauvegarder d'abord le fichier original
        const originalPath = await saveFileToDevice(file, 'image');
        logMessage(`Profil sauvegardé: ${originalPath}`);

        window.resolveLocalFileSystemURL(originalPath, function (fileEntry) {

            createCircularImageFromFileEntry(fileEntry)
                .then(async (circularImageData) => {
                    try {
                        // Sauvegarder l'image circulaire
                        const circularImagePath = await saveBase64ToDeviceForCirculareIMg(
                            circularImageData.split(',')[1],
                            `circular_profile_${Date.now()}.png`
                        );

                        selectedProfilPath = circularImagePath;
                        logMessage('✅ Image circulaire créée: ' + circularImagePath);

                        // Aperçu
                        const preview = document.getElementById('videoPreview');
                        preview.src = circularImageData;
                        preview.style.display = 'block';
                        document.getElementById('imagePlaceholder').style.display = 'none';

                    } catch (error) {
                        logMessage('❌ Erreur sauvegarde cercle: ' + error.message);
                    }
                })
                .catch(error => {
                    logMessage('❌ Erreur création cercle: ' + error.message);
                    // Fallback: utiliser l'image originale
                    selectedProfilPath = originalPath;
                });
        }, function (error) {
            logMessage('❌ Erreur accès fichier: ' + error.code);
        });

    } catch (error) {
        logMessage('❌ Erreur: ' + error);
    }
}


// Fonction de sauvegarde de l'image circulaire
function saveBase64ToDeviceForCirculareIMg(base64Data, fileName) {
    return new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(dataDirectory, function (dir) {
            dir.getFile(fileName, { create: true }, function (fileEntry) {
                fileEntry.createWriter(function (fileWriter) {
                    fileWriter.onwriteend = function () {
                        // RETOURNER LE NATIVE URL pour FFmpeg
                        resolve(fileEntry.nativeURL);
                    };
                    fileWriter.onerror = function (e) {
                        reject('Erreur écriture fichier: ' + e.toString());
                    };

                    // Convertir Base64 en Blob
                    const byteCharacters = atob(base64Data);
                    const byteArrays = [];
                    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
                        const slice = byteCharacters.slice(offset, offset + 512);
                        const byteNumbers = new Array(slice.length);
                        for (let i = 0; i < slice.length; i++) {
                            byteNumbers[i] = slice.charCodeAt(i);
                        }
                        const byteArray = new Uint8Array(byteNumbers);
                        byteArrays.push(byteArray);
                    }
                    const blob = new Blob(byteArrays, { type: 'image/png' });
                    fileWriter.write(blob);
                });
            }, reject);
        }, reject);
    });
}

// Enregistrement des fichier dans le datadirectory de l'app
function saveFileToDevice(file, type) {
    return new Promise((resolve, reject) => {
        fileName = `${type}_${Date.now()}.${file.name.split('.').pop()}`;
        const filePath = dataDirectory + fileName;

        window.resolveLocalFileSystemURL(dataDirectory, function (dir) {
            dir.getFile(fileName, { create: true }, function (fileEntry) {
                fileEntry.createWriter(function (fileWriter) {
                    fileWriter.onwriteend = function () {
                        resolve(filePath);
                    };
                    fileWriter.onerror = function (e) {
                        reject('Erreur écriture fichier: ' + e.toString());
                    };
                    fileWriter.write(file);
                });
            });
        });
    });
}

// Fonction de traitement et de génération de la vidéo signée
async function generateVideo() {
    if (!selectedPrincipalPath || !selectedSignaturePath || !selectedProfilPath) {
        alert('Veuillez sélectionner la vidéo a signée, la signature et la photo de profil');
        return;
    }

    document.getElementById('loading').style.display = 'block';
    document.getElementById('generateBtn').disabled = true;
    document.getElementById('progressLog').innerHTML = '';
    const userName = document.getElementById('nomUser').value;
    try {

        // stocker la vidéo a enregistrer dans cordova.file.externalDataDirectory 
        //sinon la sauvegarde dans la galerie est impossible
        const outputFileName = `video_${Date.now()}.mp4`;
        var outputPath = null;

        if (device.platform === 'Android') {
            outputPath = cordova.file.externalDataDirectory + outputFileName;
        } else {
            outputPath = cordova.file.tempDirectory + outputFileName;
        }

        const outputFileName1 = `video_principal_${Date.now()}.mp4`;
        const outputPath1 = dataDirectory + outputFileName1;

        const outputFileName2 = `video_signature_${Date.now()}.mp4`;

        const outputPath2 = dataDirectory + outputFileName2;


        // Nettoyer les chemins
        const cleanSelectedPrincipalPath = getCleanPath(selectedPrincipalPath);
        const cleanSelectedSignaturePath = getCleanPath(selectedSignaturePath);
        const cleanSelectedProfilPath = getCleanPath(selectedProfilPath);
        const cleanOutputPath = getCleanPath(outputPath);
        const cleanOutputPath1 = getCleanPath(outputPath1);
        const cleanOutputPath2 = getCleanPath(outputPath2);
        const tonTexte = "Further Market";

        logMessage('🎨 Création de l\'image texte...');
        const textImagePath = await saveTextImageToFile(
            userName || tonTexte,
            `text_${Date.now()}.png`,
            {
                fontSize: 40,
                backgroundColor: 'rgba(0, 0, 0, 0.14)',
                textColor: '#FFFFFF',
                stroke: true,
                strokeColor: '#000000'
            }
        );
        const cleanTextImagePath = getCleanPath(textImagePath);
        logMessage('✅ Image texte créée');

        // Les DEUX vidéos en 576x1024 avec les mêmes paramètres
        // Avec crop pour éviter la déformation mais remplir l'espace
       // const cmdNorm1 = `-i "${cleanSelectedPrincipalPath}" -vf "scale=576:1024:force_original_aspect_ratio=increase:flags=lanczos,crop=576:1024,setsar=1" -c:v libx264 -preset veryfast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath1}"`;
       const cmdNorm1 = `-i "${cleanSelectedPrincipalPath}" -vf "scale=576:1024:force_original_aspect_ratio=decrease:flags=lanczos,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30" -c:v libx264 -preset fast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath1}"`;

       //const cmdNorm2 = `-i "${cleanSelectedSignaturePath}" -i "${cleanSelectedProfilPath}" -i "${cleanTextImagePath}" -filter_complex "[0:v]scale=576:1024:force_original_aspect_ratio=increase:flags=lanczos,crop=576:1024,setsar=1,fps=15[bg];[1:v]scale=150:150:force_original_aspect_ratio=decrease:flags=lanczos,pad=150:150:(ow-iw)/2:(oh-ih)/2:color=black@0[profile_norm];[2:v]scale=400:150:force_original_aspect_ratio=decrease:flags=lanczos,pad=400:150:(ow-iw)/2:(oh-ih)/2:color=black@0[text_norm];[profile_norm]pad=400:ih:(400-iw)/2:0:color=black@0[profile_centered];[profile_centered][text_norm]vstack=inputs=2[image_and_text];[bg][image_and_text]overlay=(W-w)/2:(H-h)/2:format=auto" -c:v libx264 -preset fast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath2}"`;

      //const cmdNorm1 = `-i "${cleanSelectedPrincipalPath}" -vf "scale=iw*min(576/iw,1024/ih):ih*min(576/iw,1024/ih):flags=lanczos,pad=576:1024:(576-iw*min(576/iw,1024/ih))/2:(1024-ih*min(576/iw,1024/ih))/2:black,setsar=1,fps=30" -c:v libx264 -preset fast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath1}"`;
       //  const cmdNorm1 = `-y -i "${cleanSelectedPrincipalPath}" -filter_complex "[0:v]scale=576:1024:force_original_aspect_ratio=increase,boxblur=30:1,crop=576:1024[bg];[0:v]scale=576:1024:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2" -c:v libx264 -preset ultrafast -crf 28 -c:a copy "${cleanOutputPath1}"`;
      //   const cmdNorm1 = `-i "${cleanSelectedPrincipalPath}" -vf "scale=576:1024:force_original_aspect_ratio=increase:flags=lanczos,crop=576:1024,setsar=1,fps=15" -c:v libx264 -preset fast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath1}"`;
       //const cmdNorm1 = `-y -i "${cleanSelectedPrincipalPath}" -filter_complex "[0:v]scale=576:1024:force_original_aspect_ratio=decrease[vid]; color=c=black:s=576x1024:d=1[bg]; [bg][vid]overlay=(W-w)/2:(H-h)/2" -c:v libx264 -preset ultrafast -crf 28 -pix_fmt yuv420p -c:a copy "${cleanOutputPath1}"`;

       const cmdNorm2 = `-i "${cleanSelectedSignaturePath}" -i "${cleanSelectedProfilPath}" -i "${cleanTextImagePath}" -filter_complex "[0:v]scale=576:1024:force_original_aspect_ratio=increase:flags=lanczos,crop=576:1024,setsar=1,fps=30[bg];[1:v]scale=150:150:force_original_aspect_ratio=decrease:flags=lanczos,pad=150:150:(ow-iw)/2:(oh-ih)/2:color=black@0[profile_norm];[2:v]scale=400:150:force_original_aspect_ratio=decrease:flags=lanczos,pad=400:150:(ow-iw)/2:(oh-ih)/2:color=black@0[text_norm];[profile_norm]pad=400:ih:(400-iw)/2:0:color=black@0[profile_centered];[profile_centered][text_norm]vstack=inputs=2[image_and_text];[bg][image_and_text]overlay=(W-w)/2:(H-h)/2:format=auto" -c:v libx264 -preset fast -crf 23 -c:a aac -movflags +faststart -y "${cleanOutputPath2}"`;


       logMessage('✅ Texte ajouté à la signature');

        console.log('command normalisation principal : ' + cmdNorm1);
        console.log('command normalisation signature :' + cmdNorm2);

        // normalise mla vidéo principal
        await executeFFmpegCommand(cmdNorm1);
        logMessage('✅ video principal normalisée');

        // normalise la signature
        await executeFFmpegCommand(cmdNorm2);
        logMessage('✅ signature normalisée');

    const cmdConcat = `-i "${cleanOutputPath1}" -i "${cleanOutputPath2}" ` +
    `-filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[outv][outa]" ` +
    `-map "[outv]" -map "[outa]" ` +
    `-c:v libx264 -c:a aac ` +
    `"${cleanOutputPath}"`;


        // Fusionne la vidéo principal et la signature
        await executeFFmpegCommand(cmdConcat);
      // await concatVideosCordova(cleanOutputPath1, cleanOutputPath2, cleanOutputPath);
        logMessage('✅ video signature superposée');

        // jouer la vidéo généré
        displayGeneratedVideo(outputPath);

        // Télécharge la video dans la galerie au clique sur le btn télécharger
        document.getElementById('downloadBtn').addEventListener('click', async () => {
            const videoPath = outputPath;
            try {
                if (!videoPath) {
                    alert("⚠️ Aucune vidéo générée à enregistrer !");
                    return;
                }
                saveVideoInGalery(videoPath);
            } catch (error) {
                console.error('❌ Erreur:', error);
            }
        });

    } catch (error) {
        logMessage('❌ Erreur: ' + error);
    } finally {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('generateBtn').disabled = false;
    }
}


/////////////////////

// Fonction de concaténation spécifique pour Cordova
async function concatVideosCordova(video1, video2, output) {
    return new Promise(async (resolve, reject) => {
        try {
            console.log('🔄 Début de la concaténation...');
            
            // Méthode avec gestion des flux audio manquants
            const cmdConcat = `-i "${video1}" -i "${video2}" ` +
                `-filter_complex "` +
                `[0:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v0];` +
                `[1:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v1];` +
                `[v0][0:a][v1]concat=n=2:v=1:a=1[outv][outa]` + // Note: pas de [1:a] si pas d'audio
                `" ` +
                `-map "[outv]" -map "[outa]" ` +
                `-c:v libx264 -preset veryfast -crf 25 ` +
                `-c:a aac -movflags +faststart ` +
                `-y "${output}"`;
            
            console.log('Commande concat:', cmdConcat);
            await executeFFmpegCommand(cmdConcat);
            
            console.log('✅ Concaténation réussie');
            resolve();
            
        } catch (error) {
            console.error('❌ Erreur concaténation méthode 1:', error);
            
            // Méthode 2: Avec génération d'audio silencieux pour la 2ème vidéo
            try {
                console.log('🔄 Tentative méthode 2 (avec audio silencieux)...');
                const cmdConcat2 = `-i "${video1}" -i "${video2}" ` +
                    `-filter_complex "` +
                    `[0:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v0];` +
                    `[1:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v1];` +
                    `aevalsrc=0:d=10[silence];` + // Génère 10 secondes de silence
                    `[v0][0:a][v1][silence]concat=n=2:v=1:a=1[outv][outa]` +
                    `" ` +
                    `-map "[outv]" -map "[outa]" ` +
                    `-c:v libx264 -preset veryfast -crf 25 ` +
                    `-c:a aac -movflags +faststart ` +
                    `-y "${output}"`;
                
                await executeFFmpegCommand(cmdConcat2);
                console.log('✅ Concaténation méthode 2 réussie');
                resolve();
                
            } catch (error2) {
                console.error('❌ Erreur concaténation méthode 2:', error2);
                
                // Méthode 3: Concaténation vidéo seulement
                try {
                    console.log('🔄 Tentative méthode 3 (vidéo seulement)...');
                    const cmdConcat3 = `-i "${video1}" -i "${video2}" ` +
                        `-filter_complex "` +
                        `[0:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v0];` +
                        `[1:v]scale=576:1024:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=576:1024:(ow-iw)/2:(oh-ih)/2:black,setsar=1[v1];` +
                        `[v0][v1]concat=n=2:v=1:a=0[outv]` + // a=0 pour pas d'audio
                        `" ` +
                        `-map "[outv]" ` +
                        `-c:v libx264 -preset veryfast -crf 25 ` +
                        `-movflags +faststart ` +
                        `-y "${output}"`;
                    
                    await executeFFmpegCommand(cmdConcat3);
                    console.log('✅ Concaténation méthode 3 réussie');
                    resolve();
                    
                } catch (error3) {
                    console.error('❌ Erreur concaténation méthode 3:', error3);
                    reject(new Error('Échec de toutes les méthodes de concaténation'));
                }
            }
        }
    });
}

// Fonction utilitaire pour écrire un fichier avec Cordova
function writeFileCordova(filePath, content) {
    return new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(cordova.file.externalDataDirectory, function(dirEntry) {
            dirEntry.getFile(filePath.split('/').pop(), {create: true}, function(fileEntry) {
                fileEntry.createWriter(function(fileWriter) {
                    fileWriter.onwriteend = function() {
                        resolve();
                    };
                    fileWriter.onerror = function(e) {
                        reject('Erreur écriture fichier: ' + e.toString());
                    };
                    var blob = new Blob([content], {type: 'text/plain'});
                    fileWriter.write(blob);
                }, reject);
            }, reject);
        }, reject);
    });
}

// Fonction utilitaire pour supprimer un fichier avec Cordova
function deleteFileCordova(filePath) {
    return new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(filePath, function(fileEntry) {
            fileEntry.remove(resolve, reject);
        }, function() {
            // Le fichier n'existe pas, on considère que c'est bon
            resolve();
        });
    });
}
////////////////////
// fonction de sauvegarde dans la galerie (Android / IOS)
function saveVideoInGalery(videoPath) {
    window.MediaScanner.mediaVideoScan(
        videoPath,
        function (result) {
            console.log('✅ MediaScanner SUCCÈS:', result);
            alert('🎉 Vidéo sauvegardée dans la galerie !');
            resolve(true);
        },
        function (error) {
            console.error('❌ MediaScanner ERREUR:', error);
            resolve(false);
        }
    );
}

// rendre l'image recuperer circulaire
function createCircularImageFromFileEntry(fileEntry) {
    return new Promise((resolve, reject) => {
        fileEntry.file(function (file) {
            const reader = new FileReader();
            reader.onload = function (e) {
                const img = new Image();
                img.onload = function () {
                    const size = 200; // largeur/hauteur finale souhaitée
                    const radius = size / 2;

                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');

                    canvas.width = size;
                    canvas.height = size;

                    ctx.beginPath();
                    ctx.arc(radius, radius, radius, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();

                    ctx.drawImage(img, 0, 0, size, size);

                    resolve(canvas.toDataURL('image/png'));
                };
                img.onerror = () => reject(new Error('Erreur chargement image'));
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error('Erreur lecture fichier'));
            reader.readAsDataURL(file);
        }, (error) => reject(new Error('Erreur accès fichier: ' + error.code)));
    });
}



// Conversion du texte en image(sur plusieurs ligne si texte trop long)
function createMultilineTextImage(text, maxWidth, options = {}) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const fontSize = options.fontSize || 24;
        const fontFamily = options.fontFamily || 'Arial';
        const lineHeight = options.lineHeight || fontSize * 1.2;
        const padding = options.padding || 20;

        ctx.font = `bold ${fontSize}px ${fontFamily}`;

        // Découper le texte en lignes
        const words = text.split(' ');
        const lines = [];
        let currentLine = words[0];

        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const width = ctx.measureText(currentLine + " " + word).width;
            if (width < maxWidth - padding * 2) {
                currentLine += " " + word;
            } else {
                lines.push(currentLine);
                currentLine = word;
            }
        }
        lines.push(currentLine);

        // ✅ Largeur fixe : toujours maxWidth
        const canvasWidth = maxWidth;
        const canvasHeight = (lines.length * lineHeight) + (padding * 2);

        canvas.width = canvasWidth;
        canvas.height = canvasHeight;

        // Fond
        ctx.fillStyle = options.backgroundColor || 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Style du texte
        ctx.font = `bold ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = options.textColor || '#FFFFFF';

        // Dessiner chaque ligne
        lines.forEach((line, index) => {
            const x = canvas.width / 2;
            const y = padding + (index * lineHeight);
            ctx.fillText(line, x, y);
        });

        console.log(`📝 Texte multiligne: ${lines.length} lignes`);
        resolve(canvas.toDataURL('image/png'));
    });
}

// fonction pour sauvegarder l'image texte
async function saveTextImageToFile(text, fileName, options = {}) {
    try {
        // Créer l'image texte
        const dataUrl = await createMultilineTextImage(text, 500, options)
        const base64Data = dataUrl.split(',')[1];

        // Sauvegarder le fichier
        const filePath = dataDirectory + fileName;
        await saveBase64ToDevice(base64Data, fileName);

        return filePath;
    } catch (error) {
        console.error('Erreur création image texte:', error);
        throw error;
    }
}

// Fonction d'execution des commande Ffmpeg
function executeFFmpegCommand(command) {
    return new Promise((resolve, reject) => {
        ffmpeg.exec(
            command,
            function (result) {
                console.log('✅ FFmpeg success:', result);
                logMessage('✅ Commande exécutée avec succès');
                resolve({
                    success: true,
                    output: result,
                    command: command,
                    timestamp: new Date().toISOString()
                });
            },
            function (error) {
                console.error('❌ FFmpeg ERROR DETAILS:');
                console.error('- Error object:', error);
                console.error('- Error type:', typeof error);
                console.error('- Error keys:', Object.keys(error));
                console.error('- Error string:', JSON.stringify(error));

                if (error && error.message) {
                    console.error('- Error message:', error.message);
                }
                if (error && error.code) {
                    console.error('- Error code:', error.code);
                }

                reject({
                    success: false,
                    error: error,
                    command: command,
                    timestamp: new Date().toISOString(),
                    errorType: 'FFMPEG_EXECUTION_ERROR'
                });
            }
        );
    });

}

// Fonction pour sauvegarder du texte vers un fichier
function saveTextToDevice(text, filePath) {
    return new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(dataDirectory, function (dir) {
            const fileName = filePath.split('/').pop();
            dir.getFile(fileName, { create: true }, function (fileEntry) {
                fileEntry.createWriter(function (fileWriter) {
                    fileWriter.onwriteend = function () {
                        resolve(fileEntry.toURL());
                    };
                    fileWriter.onerror = function (e) {
                        reject('Erreur sauvegarde texte: ' + e.toString());
                    };

                    const blob = new Blob([text], { type: 'text/plain' });
                    fileWriter.write(blob);
                });
            });
        });
    });
}
