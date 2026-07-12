import dotenv from "dotenv";

dotenv.config();

async function runTest() {
  try {
    const apiKey = process.env.GEMINI_API_KEY || '';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await response.json();
    
    console.log("Models available to your API key:");
    if (data.models) {
      data.models.forEach((m: any) => {
        if (m.name.includes("gemini")) {
          console.log(m.name);
        }
      });
    } else {
      console.log(data);
    }
  } catch (err) {
    console.error(err);
  }
}

runTest();
