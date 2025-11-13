# OpenAI Integration Guide

## Overview

The app now uses **OpenAI GPT-4o Vision** instead of Google Gemini for receipt parsing. GPT-4o is OpenAI's most advanced multimodal model with excellent vision capabilities.

## What Changed

### API Integration
- **Before**: Google Gemini API (`@google/generative-ai`)
- **After**: OpenAI API (`openai`)
- **Model**: GPT-4o (supports vision/image analysis)

### Configuration
- Environment variable changed from `GEMINI_API_KEY` to `OPENAI_API_KEY`
- Updated in:
  - `.env`
  - `.env.example`
  - `vercel.json`
  - All documentation

### API Endpoint
File: `app/api/receipts/parse/route.ts`
- Uses OpenAI's Chat Completions API with vision
- Sends base64-encoded images to GPT-4o
- Extracts items and prices in JSON format

## Getting Your OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (you won't be able to see it again!)
5. Add it to your `.env` file:
   ```
   OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxx
   ```

## Pricing

OpenAI GPT-4o Vision pricing (as of 2025):
- **Input**: ~$2.50 per 1M tokens
- **Images**: Varies by size, typically $0.001-0.003 per image
- **Very affordable** for typical receipt scanning usage

Example: Scanning 100 receipts might cost ~$0.30

## API Features

### Advantages of GPT-4o Vision
- ✅ **Excellent accuracy** on receipt text extraction
- ✅ **Handles poor quality** images well
- ✅ **Multi-language** support
- ✅ **Structured output** (JSON parsing)
- ✅ **Fast processing** (~2-3 seconds per receipt)

### Supported File Formats
- **Images**: JPG, PNG, WEBP
- **Documents**: PDF (experimental)

## How It Works

1. **Upload**: User uploads a receipt image
2. **Convert**: Image is converted to base64 encoding
3. **Send**: Base64 image sent to OpenAI GPT-4o Vision API
4. **Parse**: GPT-4o extracts items and prices
5. **Validate**: Response is parsed as JSON
6. **Store**: Items are saved to the database

## Sample API Request

```typescript
const response = await openai.chat.completions.create({
  model: "gpt-4o",
  messages: [
    {
      role: "user",
      content: [
        { type: "text", text: "Extract items and prices..." },
        {
          type: "image_url",
          image_url: {
            url: `data:image/jpeg;base64,${base64Image}`,
          },
        },
      ],
    },
  ],
  max_tokens: 1000,
});
```

## Expected Response Format

```json
[
  {"name": "Coffee", "price": 4.50},
  {"name": "Sandwich", "price": 8.99},
  {"name": "Cookie", "price": 2.50}
]
```

## Troubleshooting

### "Invalid API key" error
- Make sure your API key starts with `sk-proj-` or `sk-`
- Verify the key is set in `.env`
- Restart the dev server after updating `.env`

### "Insufficient quota" error
- Check your OpenAI billing dashboard
- Add payment method if needed
- Free tier has limited usage

### Poor parsing quality
- Ensure image is clear and well-lit
- Try different angles or lighting
- Supported formats: JPG, PNG, WEBP

### Rate limiting
- Free tier: 3 requests/minute
- Paid tier: 500 requests/minute
- Add delays between uploads if needed

## Testing

To test the OpenAI integration:

1. Start the dev server:
   ```bash
   npm run dev
   ```

2. Create a test session with friends

3. Upload a sample receipt image

4. Check the console for API responses

5. Verify items are extracted correctly

## Migration from Gemini

If you have existing code using Gemini:
- ✅ All environment variables updated
- ✅ API endpoints updated
- ✅ Documentation updated
- ✅ No database changes needed
- ✅ Build successful

## Next Steps

1. Get your OpenAI API key
2. Add it to `.env`
3. Test with sample receipts
4. Adjust prompt if needed for better accuracy
5. Monitor usage in OpenAI dashboard

## Resources

- [OpenAI API Documentation](https://platform.openai.com/docs)
- [GPT-4o Vision Guide](https://platform.openai.com/docs/guides/vision)
- [Pricing Calculator](https://openai.com/pricing)
- [API Status](https://status.openai.com/)
