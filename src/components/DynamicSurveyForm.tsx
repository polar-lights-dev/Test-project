
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { SurveyQuestion, SurveyData } from "@/types/review";
import { Sparkles } from "lucide-react";
import StarRating from "./StarRating";
import { generateEnhancedComment } from "@/lib/commentGenerator";

interface DynamicSurveyFormProps {
  questions: SurveyQuestion[];
  onSubmit: (data: SurveyData) => void;
  isLoading: boolean;
  storeId?: string; // 店舗IDを追加
}

const DynamicSurveyForm = ({
  questions,
  onSubmit,
  isLoading,
  storeId,
}: DynamicSurveyFormProps) => {
  const [checkboxSelections, setCheckboxSelections] = useState<{
    [key: string]: string[];
  }>({});

  const form = useForm<SurveyData>({
    defaultValues: {},
  });

  const handleCheckboxChange = (
    questionId: string,
    option: string,
    checked: boolean,
    maxSelections?: number
  ) => {
    setCheckboxSelections((prev) => {
      const currentSelections = prev[questionId] || [];
      let newSelections: string[];

      if (checked) {
        // If we've reached max selections and trying to add more, don't add
        if (maxSelections && currentSelections.length >= maxSelections) {
          return prev;
        }
        newSelections = [...currentSelections, option];
      } else {
        newSelections = currentSelections.filter((item) => item !== option);
      }

      // Update the form value
      form.setValue(`question_${questionId}`, newSelections);

      return {
        ...prev,
        [questionId]: newSelections,
      };
    });
  };

  const handleSubmit = () => {
    console.log("DynamicSurveyForm handleSubmit called");
    const formData = form.getValues();
    console.log("Form data:", formData);
    onSubmit(formData);
  };

  // Initialize form with default checkbox values
  React.useEffect(() => {
    questions.forEach((question, index) => {
      if (question.type === "checkbox") {
        form.setValue(`question_${index}`, []);
      }
    });
  }, [questions, form]);

  const [isGenerating, setIsGenerating] = useState(false);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
        {questions.map((question, index) => {
          const fieldId = `question_${index}`;

          return (
            <div
              key={index}
              className="mb-8 pb-8 border-b border-gray-200 last:border-0 transition-all hover:bg-gray-50/50 rounded-lg p-4"
            >
              <h3 className="text-base font-semibold mb-4 text-brand-700">
                {question.label}
              </h3>

              {question.type === "radio" && question.options && (
                <FormField
                  control={form.control}
                  name={fieldId}
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormControl>
                        <RadioGroup
                          onValueChange={(value) => field.onChange(value)}
                          value={(field.value as string) || ""}
                          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                        >
                          {question.options.map((option, optIndex) => {
                            const isSelected = field.value === option;
                            return (
                              <div
                                key={optIndex}
                                className={`relative border-2 rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                                  isSelected
                                    ? "border-brand-500 bg-brand-50 shadow-md"
                                    : "border-gray-200 bg-white hover:border-brand-300 hover:shadow-sm"
                                }`}
                              >
                                <FormItem className="flex items-center space-x-3 space-y-0 m-0">
                                  <FormControl>
                                    <RadioGroupItem
                                      value={option}
                                      className="text-brand-600"
                                    />
                                  </FormControl>
                                  <FormLabel className="font-medium cursor-pointer text-gray-700 flex-1 leading-relaxed">
                                    {option}
                                  </FormLabel>
                                </FormItem>
                              </div>
                            );
                          })}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {question.type === "checkbox" && question.options && (
                <div className="space-y-3">
                  {question.maxSelections && (
                    <FormDescription className="text-sm bg-brand-50 text-brand-700 p-2 rounded-md inline-block">
                      {`最大${question.maxSelections}個まで選択できます`}
                    </FormDescription>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {question.options.map((option, optIndex) => {
                      const selections = checkboxSelections[index] || [];
                      const isChecked = selections.includes(option);
                      const isDisabled =
                        question.maxSelections &&
                        selections.length >= question.maxSelections &&
                        !isChecked;

                      return (
                        <div
                          key={optIndex}
                          className={`relative border-2 rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                            isChecked
                              ? "border-brand-500 bg-brand-50 shadow-md"
                              : isDisabled
                              ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                              : "border-gray-200 bg-white hover:border-brand-300 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <Checkbox
                              id={`${fieldId}-${optIndex}`}
                              checked={isChecked}
                              disabled={isDisabled}
                              onCheckedChange={(checked) => {
                                handleCheckboxChange(
                                  String(index),
                                  option,
                                  !!checked,
                                  question.maxSelections
                                );
                              }}
                              className="text-brand-600 border-gray-300"
                            />
                            <label
                              htmlFor={`${fieldId}-${optIndex}`}
                              className="text-sm font-medium leading-relaxed cursor-pointer text-gray-700 flex-1"
                            >
                              {option}
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {question.type === "star" && (
                <FormField
                  control={form.control}
                  name={fieldId}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="mb-2 block text-sm font-medium text-gray-700">
                        {question.label}
                      </FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {question.type === "text" && (
                <FormField
                  control={form.control}
                  name={fieldId}
                  render={({ field }) => (
                    <FormItem>
                      <div className="relative">
                        <FormControl>
                          <Textarea
                            placeholder="ご意見をご自由にお書きください"
                            className="resize-none bg-white border-gray-200 focus:border-brand-300 focus:ring-brand-200 min-h-[120px] pr-24"
                            {...field}
                          />
                        </FormControl>

                        <Button
                          type="button"
                          size="sm"
                          className="absolute bottom-2 right-2 h-8 px-2 py-0.5 text-xs bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-full shadow flex items-center space-x-1"
                          onClick={async () => {
                            setIsGenerating(true);
                            const fullFormData = form.getValues();

                            try {
                              const result = await generateEnhancedComment({
                                formData: fullFormData,
                                type: "user",
                                storeId: storeId, // 店舗IDを追加
                              });
                              
                              form.setValue(fieldId, result.result);
                            } catch (err) {
                              console.error("生成失敗:", err);
                              form.setValue(fieldId, "AI生成に失敗しました");
                            } finally {
                              setIsGenerating(false);
                            }
                          }}
                        >
                          {isGenerating ? (
                            <>
                              <svg
                                className="w-4 h-4 animate-spin text-gray-600"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                ></circle>
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                              </svg>
                              <span>生成中...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 text-gray-600" />
                              <span>AIで生成</span>
                            </>
                          )}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          );
        })}

        <div className="flex justify-center pt-6">
          <Button
            type="submit"
            className="w-full md:w-auto px-10 py-6 text-base font-medium bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 shadow-lg hover:shadow-xl transition-all hover:translate-y-[-2px] rounded-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center">
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                生成中...
              </span>
            ) : (
              "レビューを生成する"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default DynamicSurveyForm;
