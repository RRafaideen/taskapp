# MICROAPP
**Note** : Peojer élaborer dans sur mes tragets Poitiers/Niort - Niort/Poiters
**Objectif** : Créer une micro application solide en un minimun de temps.

## Simple Task App
### Objectif
Créer une api qui permet enregistrer des tâches/todos. Chaque tâches 
est lié a un membre. Tout le monde peux voir toutes les tâches ou les 
membres enregistrées. Pas de restriction pour créer un membre. On peu 
modifier une tache ou un membre. L'email et obligatoire et unique pour 
créer un nouveau membre. L'api ne prend en charge que le JSON en entrée 
et en sortie.

### Contraintes
- Base de donnée relationnel
- Pas de dépendances externe 
- L'api doit avoir ses [endpoints](./doc/endpoints.md)
- Un seul fichier c'est bien aussi (Optionnel)
- Rédiger des tests d'intégrations (Optionnel)
- Dockerfile (Optionnel)
- Docker compose (Optionnel)

---

### Lancer le projet
Plusieurs choix s'offre à vous.<br><br>
A la racine du projet :

Start avec npm 
```sh
$ npm run start
```
Start avec npm avec un conteneur
```sh
$ npm run start:docker
```
Start avec npm en watch
```sh
$ npm run start:dev
```
Start avec npm en watch avec un contener 
```sh
$ npm run start:dev:docker
```
Start avec docker
```sh
$ docker run --rm -v "$PWD":/home/app -w /home/app -u node:node -p 3000:3000 node:slim npm run start
```
Start avec docker en watch
```sh
$ docker run --rm -v "$PWD":/home/app -w /home/app -u node:node -p 3000:3000 node:slim npm run start:dev
```
Start avec node cli
```sh
$ node --experimental-transform-types src/Main.ts --start --server-host 0.0.0.0 --server-port 3000 --db-file microapp
```
