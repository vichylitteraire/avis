# Site d’avis — HTML, CSS et JavaScript

## Fichiers

- `index.html` — contenu de la page
- `styles.css` — design bleu marine et blanc, adapté aux mobiles
- `script.js` — étoiles, moyenne et envoi du formulaire
- `config.js` — connexion à Supabase
- `supabase-schema.sql` — table destinée à enregistrer les réponses

## Connexion à Supabase

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, exécutez le contenu de `supabase-schema.sql`.
3. Dans **Project Settings → API**, copiez l’URL du projet et la clé publique `anon`.
4. Remplacez les deux valeurs d’exemple dans `config.js`.

La clé `anon` est une clé publique prévue pour être utilisée dans un site web. La politique SQL fournie autorise uniquement l’ajout d’un avis, pas la lecture publique des réponses.

Vous pouvez ensuite déposer tous les fichiers sur GitHub et publier le dossier avec GitHub Pages ou un autre hébergeur statique.
