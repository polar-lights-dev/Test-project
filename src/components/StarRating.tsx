import { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
}

const StarRating = ({ value, onChange }: StarRatingProps) => {
  return (
    <div className="flex space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="text-yellow-500 hover:text-yellow-500 transition-colors"
        >
          <Star
            fill={star <= value ? "currentColor" : "none"}
            stroke="currentColor"
            className="w-6 h-6"
          />
        </button>
      ))}
    </div>
  );
};

export default StarRating;