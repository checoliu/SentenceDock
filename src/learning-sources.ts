import type{senseProvenance}from'./sense-provenance';
import type{contextSelection}from'./context-selection';
import type{DictionaryResult}from'./dictionary';
import type{MeaningPrecision}from'./meaning-policy';
import type {Selection} from './components/Reader';
import type {WordDetails} from './word-details';
export type LearningSourcesContext={selection:Selection;citation:string;dictionaryReview?:{result:DictionaryResult;precision:MeaningPrecision;evidence?:ReturnType<typeof senseProvenance>;selection?:ReturnType<typeof contextSelection>};unscopedIPA?:string[];details:WordDetails|null;savedSentence?:string;savedTitle?:string};
export const OPEN_LEARNING_SOURCES='sentence-dock:open-learning-sources';
export function openLearningSources(context:LearningSourcesContext){
 window.dispatchEvent(new CustomEvent(OPEN_LEARNING_SOURCES,{detail:context}));
}
