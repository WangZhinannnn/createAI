export interface QuestionItem {
  id: string;
  type: string;
  question: string;
  answer: string;
  analysis: string;
  knowledge_point: string;
  difficulty: number;
}

export interface HomeworkResp {
  meta: {
    grade: string;
    subject: string;
    topic: string;
    generated_at: string;
  };
  basic: QuestionItem[];
  improve: QuestionItem[];
  expand: QuestionItem[];
}

export interface GradingItem {
  question_id: string;
  question: string;
  type?: string;
  reference_answer: string;
  student_answer: string;
  knowledge_tags?: string[];
}

export interface GradingDetail {
  question_id: string;
  question: string;
  student_answer: string;
  reference_answer: string;
  verdict: string;
  score: number;
  step_scores?: Record<string, number>;
  error_reason: string;
  comment: string;
  knowledge_tags: string[];
}

export interface WrongBookItem {
  question_id: string;
  question: string;
  student_answer: string;
  correct_answer: string;
  error_reason: string;
  knowledge_tags: string[];
}

export interface GradingResp {
  result: {
    student_id: string;
    student_name: string;
    summary: {
      total: number;
      correct: number;
      partial: number;
      wrong: number;
      accuracy: number;
    };
    details: GradingDetail[];
    wrong_book: WrongBookItem[];
    weak_points: Record<string, number>;
  };
}

export interface CommentResp {
  student_name: string;
  accuracy?: number;
  comments: { style: string; text: string }[];
  suggestions?: string[];
}
