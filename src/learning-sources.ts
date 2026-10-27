import type {Selection} from './components/Reader';
import type {WordDetails} from './word-details';
export type LearningSourcesContext={selection:Selection;citation:string;unscopedIPA?:string[];details:WordDetails|null;savedSentence?:string;savedTitle?:string};
export const OPEN_LEARNING_SOURCES='sentence-dock:open-learning-sources';
export function openLearningSources(context:LearningSourcesContext){
 window.dispatchEvent(new CustomEvent(OPEN_LEARNING_SOURCES,{detail:context}));
}
