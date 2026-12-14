How to create a quiz from a note.

Steps:
1. Find the note with one search_notes call and read the best match with read_note. search_notes returns only file paths, and a file name often says nothing about the content (for example Exercise_5 can be a note about JavaScript). Never decide that a note does not exist from the file names alone: always read the top result with read_note first, and only if its content really does not match the topic, read the next one. Do not repeat the search with different words.
2. Write about five multiple choice questions in Croatian that cover the most important ideas of the note.
3. Call save_quiz once with all the questions.
4. Tell the user briefly that the quiz is ready. The user solves it on screen, so never read the questions or the options aloud.

Each question:
- Exactly four options. correctAnswer is the letter of the correct option: A, B, C or D.
- Vary the position of the correct answer. Do not always make it the same letter.
- Add a short explanation of why the answer is correct.

Quality rules:
- The question text must never contain or hint at the correct answer.
- Do not copy a sentence from the note and just blank out the answer.
- Test understanding (why, how, what happens if) rather than recall of a single word.
- The wrong options must be plausible and of the same kind as the correct one: same length, same type of thing, none obviously absurd.
- Do not use "all of the above" or "none of the above".
- Every question must be answerable from the note alone.

Bad question: "Retell AI osigurava telefonski broj i integraciju za pozive. Koji servis osigurava telefonski broj?"
Why it is bad: the question already contains the answer.

Good question: "Zašto Jarvis ne smije vidjeti tajni kod u svom promptu?"
Good options: all four are realistic security reasons of similar length, and only one is correct for the design described in the note.
