
import { GoogleGenAI, Type } from "@google/genai";
import { Person, RecognitionResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const identifyPerson = async (capturedImageBase64: string, database: Person[]): Promise<RecognitionResult> => {
  if (database.length === 0) {
    return { matchFound: false, confidence: 0, notes: "بانک اطلاعاتی خالی است." };
  }

  // Prepare the parts for Gemini
  // We send the captured image and the reference images from our database
  const targetImagePart = {
    inlineData: {
      mimeType: 'image/jpeg',
      data: capturedImageBase64.split(',')[1] || capturedImageBase64,
    },
  };

  const referenceParts = database.map((person, index) => ({
    text: `Reference ${index + 1}: This is ${person.name} (ID: ${person.id}). Info: ${person.description}`,
  }));

  const referenceImageParts = database.map((person) => ({
    inlineData: {
      mimeType: 'image/jpeg',
      data: person.imageData.split(',')[1] || person.imageData,
    },
  }));

  const prompt = `
    You are a professional facial recognition system. 
    Analyze the first image provided (the target) and compare it against the reference images provided in the database.
    Identify if the person in the target image matches any person in the reference images.
    
    CRITICAL: 
    - The person might be wearing a mask, sunglasses, or have a different hairstyle. 
    - Look for persistent facial features (eyes, forehead, ear shape, etc.).
    - If a match is found, return the ID of the person.
    - If no clear match exists, return matchFound as false.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { text: prompt },
          targetImagePart,
          ...referenceParts,
          ...referenceImageParts,
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchFound: { type: Type.BOOLEAN },
            personId: { type: Type.STRING },
            confidence: { type: Type.NUMBER, description: "0 to 1 scale" },
            notes: { type: Type.STRING },
          },
          required: ["matchFound", "confidence"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result as RecognitionResult;
  } catch (error) {
    console.error("Recognition Error:", error);
    return { matchFound: false, confidence: 0, notes: "خطا در پردازش تصویر." };
  }
};
