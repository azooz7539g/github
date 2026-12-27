// Exam question records. ok = index of the correct option (-1: no printed option is right). flag = judgement call, check the textbook.
export const tf = (n, b, text, ok, why, f = '', flag = 0) => ({n, b, text, tf: true, ok, why, f, flag});
export const mc = (n, b, text, opts, ok, why, f = '', en = 0, bl = '') => ({n, b, text, opts, ok, why, f, en, bl});
