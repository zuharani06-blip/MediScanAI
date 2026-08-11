require("dotenv").config();

console.log(
  "Gemini API key loaded:",
  !!process.env.GEMINI_API_KEY
);

const express = require("express");
const { GoogleGenAI } = require("@google/genai");

const app = express();

app.use(express.json({ limit: "10mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


app.get("/", (req, res) => {
  res.json({
    message: "MediScanAI server is running!",
  });
});


app.post("/analyze-prescription", async (req, res) => {
  try {

    const { imageBase64, mimeType } = req.body;


    if (!imageBase64) {
      return res.status(400).json({
        error: "Prescription image is required.",
      });
    }


    const response = await ai.models.generateContent({

      model: "gemini-3.6-flash",

      contents: [
        {
          role: "user",

          parts: [

            {
              inlineData: {
                mimeType: mimeType || "image/jpeg",
                data: imageBase64,
              },
            },


            {
              text: `
Analyze this prescription image.

Return every medicine in this exact format:

MEDICINE 1

Name:
Strength/Dosage:
Timing:
Instructions:
Common Purpose:


MEDICINE 2

Name:
Strength/Dosage:
Timing:
Instructions:
Common Purpose:


MEDICINE 3

Name:
Strength/Dosage:
Timing:
Instructions:
Common Purpose:


Rules:

- Start directly with MEDICINE 1.
- Create a separate MEDICINE section for every medicine.
- Never put two medicines inside one MEDICINE section.
- Keep every medicine completely separate.
- Keep one empty line between fields.
- Keep one empty line between medicines.
- Do not add introduction.
- Do not add summary.
- Do not add disclaimer.
- Do not write "Based on the provided prescription".
- Do not combine medicines.
- Do not guess any information.

If something is unclear write:
"Not clearly visible"

Make the response clean and easy to read.
`
            }

          ],
        },
      ],
    });


    console.log("GEMINI RESULT:", response.text);


    res.json({

      success: true,

      result: response.text || "No result received.",

    });


  } catch (error) {

    console.error("GEMINI ERROR:", error);


    res.status(500).json({

      success: false,

      error: error.message || "Gemini analysis failed.",

    });

  }
});


const PORT = 3000;


app.listen(PORT, () => {

  console.log(
    `MediScanAI server running on http://localhost:${PORT}`
  );

});