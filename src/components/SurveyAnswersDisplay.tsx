
import { SurveyQuestion, SurveyData } from "@/types/review";

interface SurveyAnswersDisplayProps {
  questions: SurveyQuestion[];
  answers: SurveyData;
  className?: string;
}

const SurveyAnswersDisplay = ({ questions, answers, className = "" }: SurveyAnswersDisplayProps) => {
  const renderAnswer = (questionIndex: number, answer: string | string[] | undefined) => {
    if (!answer) return "-";
    
    if (Array.isArray(answer)) {
      return answer.join(", ");
    }
    
    return answer;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {questions.map((question, index) => {
        const questionKey = `question_${index}`;
        const answer = answers[questionKey];
        
        return (
          <div key={index} className="border rounded-lg p-4 bg-gray-50">
            <h4 className="font-medium text-sm text-gray-700 mb-2">
              質問 {index + 1}: {question.label}
            </h4>
            <div className="bg-white p-3 rounded border">
              <p className="text-sm text-gray-800">
                {renderAnswer(index, answer)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SurveyAnswersDisplay;
