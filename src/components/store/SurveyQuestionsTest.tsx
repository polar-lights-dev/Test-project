import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { getStoreQuestions, getDefaultQuestions } from "@/lib/surveyQuestions";
import { defaultSurveyQuestions } from "@/lib/surveyQuestionsPrompt";

const SurveyQuestionsTest = () => {
  const [storeQuestions, setStoreQuestions] = useState<any>(null);
  const [defaultQuestions, setDefaultQuestions] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const testQuestions = async () => {
      try {
        // Get default questions
        const defaultQ = getDefaultQuestions();
        setDefaultQuestions(defaultQ);

        // Get current user's store questions
        const user = auth.currentUser;
        if (user?.email) {
          const storesRef = collection(db, "stores");
          const q = query(storesRef, where("email", "==", user.email));
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            const storeDoc = querySnapshot.docs[0];
            const questions = await getStoreQuestions(storeDoc.id);
            setStoreQuestions(questions);
          }
        }
      } catch (error) {
        console.error("Error testing questions:", error);
      } finally {
        setIsLoading(false);
      }
    };

    testQuestions();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Default Questions (from surveyQuestionsPrompt.ts)</CardTitle>
          <CardDescription>Questions loaded from the default file</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
            {JSON.stringify(defaultQuestions, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Store Questions (from Firestore)</CardTitle>
          <CardDescription>Questions loaded from store's Firestore document</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
            {JSON.stringify(storeQuestions, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default Questions (from surveyQuestionsPrompt.ts) - Direct Import</CardTitle>
          <CardDescription>Questions imported directly from the file</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
            {JSON.stringify(defaultSurveyQuestions, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
};

export default SurveyQuestionsTest; 