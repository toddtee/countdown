import wordsUrl from './words.txt?url';

let request;

export const loadWords = () => request ??= fetch(wordsUrl)
    .then(response => response.text())
    .then(text => text.trim().split('\n'))
    .catch(error => {
        request = undefined;
        throw error;
    });
