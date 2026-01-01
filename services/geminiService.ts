/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI, Type } from "@google/genai";
import { TypographyDesign, CompositionStyle, VisualStyle } from "../types";
import { AVAILABLE_FONTS } from "./fontData";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates a typography design recipe based on the user's prompt and selected controls.
 * Returns structured JSON to be rendered by the client-side engine.
 */
export const generateTypographyDesign = async (
  prompt: string, 
  composition: CompositionStyle,
  style: VisualStyle
): Promise<TypographyDesign> => {
  try {
    const fontsList = AVAILABLE_FONTS.join(', ');
    
    const systemPrompt = `
      You are an elite Industrial Typography Director. 
      Your goal is to create high-impact, techno-industrial typographic compositions for video motion graphics.
      
      You will be given a text input, a Composition Strategy, and a Visual Style.
      
      **STRICT COLOR PALETTE RULES**:
      - You may ONLY use the following colors. No blues, greens, purples, etc.
      - **Backgrounds**: #000000 (Black), #111111 (Dark Grey), #FFFFFF (White).
      - **Primary Text**: #FFFFFF (White), #000000 (Black), #FF0000 (Red).
      - **Accents**: #FF0000 (Red), #CC0000 (Dark Red), #FFFFFF (White), #000000 (Black).
      - Ensure high contrast.
      
      **STYLE DEFINITIONS**:
      - **BRUTALIST**: Raw, unpolished, heavy weights, maximalist.
      - **MINIMAL**: Clean, lots of negative space, swiss-style functionalism.
      - **GLITCH**: Disordered, mixed sizing, technical errors aesthetic.
      - **INDUSTRIAL**: Heavy machinery, stenciled looks, warning label aesthetic.
      - **FUTURISTIC**: High-tech, sleek, fast, orbital.
      - **VAPORWAVE**: Retro-future wireframe feel, wide tracking, thinner weights (interpreted within red/black/white palette).
      - **BAUHAUS**: Geometric purity, strong block hierarchy, functional alignment.
      - **CYBERNETIC**: High density information, data-stream look, monospaced feel.
      - **DECONSTRUCTED**: Broken rhythm, erratic spacing, avant-garde fragmentation.
      - **KINETIC**: Implied motion, progressive scaling (small to large), speed-oriented.
      - **DISTORTED**: Digital artifacts, warped letterforms, signal noise aesthetic.
      - **OUTLINE**: Stroke-only rendering, wireframe aesthetic, no fill, structural look.

      **COMPOSITION DEFINITIONS**:
      - **CENTRAL**: Everything anchored to the center axis. Balanced.
      - **GRID**: Strictly aligned to a visible or invisible grid system.
      - **CHAOTIC**: Scattered, overlapping, intentionally unbalanced.
      - **SWISS**: Asymmetrical balance, strong flush-left alignment, structured hierarchy.
      - **ASYMMETRICAL**: Off-center, dynamic tension.
      - **RADIAL**: Elements scaling outward from a central point, concentric feel.
      - **MODULAR**: Distinct blocks of text separated like UI panels or bento-grids.
      - **OVERLAP**: Extremely tight line height and negative tracking, elements touching or merging.
      - **BORDERLINE**: Content pushed to the extreme edges of the canvas, leaving a negative space void in center.
      - **DIAGONAL**: Stair-stepped layout, cascading offsets creating a slope effect.
      - **LAYERED**: Stacked text elements, often repeating lines with identical content to create depth.
      - **PERSPECTIVE**: Lines decreasing or increasing in scale drastically to simulate receding into distance.
      - **VORTEX**: Text swirling in a spiral formation towards the center.
      - **WAVE**: Text undulating along a sine wave path.
      - **MIRROR**: Text duplicated and reflected to create symmetry.
      - **ECHO**: Repeating trails of text fading into the distance.
      - **GLYPHIC**: Text treated as individual totems or icons arranged in a pattern.
      
      Your task is to:
      1. Analyze the text for rhythm and hierarchy.
      2. Select a suitable font from: [${fontsList}].
      3. Apply the requested COMPOSITION (${composition}) and STYLE (${style}).
      4. Break the text into logical lines/chunks.
      5. Assign scale and tracking to create the specific look requested.
      
      Output JSON strictly.
    `;

    const userInstructions = `
      Input Text: "${prompt}"
      Target Composition: ${composition}
      Target Style: ${style}
      
      Generate a design recipe.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: userInstructions,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fontFamily: { type: Type.STRING, enum: AVAILABLE_FONTS },
            layoutMode: { type: Type.STRING, enum: ['STACKED', 'WIDE', 'BLOCK', 'JUSTIFIED', 'SCATTER'] },
            style: { type: Type.STRING, enum: [
                'BRUTALIST', 'MINIMAL', 'GLITCH', 'INDUSTRIAL', 'FUTURISTIC',
                'VAPORWAVE', 'BAUHAUS', 'CYBERNETIC', 'DECONSTRUCTED', 'KINETIC',
                'DISTORTED', 'OUTLINE'
            ] },
            lines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  scale: { type: Type.NUMBER },
                  tracking: { type: Type.NUMBER },
                  alignment: { type: Type.STRING, enum: ['left', 'center', 'right'] },
                  offsetY: { type: Type.NUMBER }
                },
                required: ['text', 'scale', 'tracking']
              }
            },
            colors: {
              type: Type.OBJECT,
              properties: {
                primary: { type: Type.STRING },
                background: { type: Type.STRING },
                accent: { type: Type.STRING }
              },
              required: ['primary', 'background']
            }
          },
          required: ['fontFamily', 'layoutMode', 'style', 'lines', 'colors']
        }
      },
    });

    const text = response.text || "{}";
    const design = JSON.parse(text) as TypographyDesign;
    return { ...design, composition };

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate typography design.");
  }
};
