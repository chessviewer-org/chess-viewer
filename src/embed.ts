import { readEmbedAddress } from '@/modules/embed/embedAddress';
import { boardView, problemView } from '@/modules/embed/embedView';

const { board, problem } = readEmbedAddress(window.location.search);
document.body.replaceChildren(board ? boardView(board) : problemView(problem));
