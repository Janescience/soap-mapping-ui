# SOAP Mapping UI - Installation Guide

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js) or **yarn**

Check your versions:
```bash
node --version
npm --version
```

## Quick Start

### 1. Install Dependencies

Open terminal in the project directory and run:

```bash
npm install
```

This will install all required packages:
- react & react-dom (^18.2.0)
- react-scripts (5.0.1)
- react-dnd & react-dnd-html5-backend (^16.0.1)
- fast-xml-parser (^4.3.2)
- lucide-react (^0.292.0)
- tailwindcss (^3.3.5)
- autoprefixer & postcss

### 2. Start Development Server

```bash
npm start
```

The application will automatically open in your browser at:
```
http://localhost:3000
```

If it doesn't open automatically, manually navigate to the URL above.

### 3. Build for Production

To create an optimized production build:

```bash
npm run build
```

This creates a `build` folder with optimized static files ready for deployment.

## Troubleshooting

### Issue: Port 3000 already in use

**Solution 1**: Close other applications using port 3000

**Solution 2**: Use a different port
```bash
PORT=3001 npm start
```

### Issue: Module not found errors

**Solution**: Delete node_modules and reinstall
```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: CORS errors when fetching WSDL

**Solution 1**: Use a CORS proxy for development
```javascript
// In wsdlParser.js, add proxy URL
const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
const response = await fetch(proxyUrl + wsdlUrl);
```

**Solution 2**: Configure your WSDL server to allow CORS

**Solution 3**: Use browser extension like "CORS Unblock" (development only)

### Issue: Tailwind styles not loading

**Solution**: Ensure tailwind directives are in `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Then restart the dev server.

## Testing the Application

### Using Sample Data

1. Start the application
2. Drag the `sample-data.json` file onto the left panel
3. The source fields will appear automatically

### Testing WSDL Integration

1. Enter a WSDL URL in the right panel
2. Click "Sync" button
3. Wait for the structure to load
4. Expand tree nodes to see fields

**Sample WSDL URLs for testing:**
- Your internal URL: `http://192.168.0.210:9081/POLNBAACTService/POLNBService/WEB-INF/wsdl/POLNBService.wsdl`
- Public test WSDL: `http://www.dneonline.com/calculator.asmx?WSDL`

### Creating a Test Mapping

1. Load source data (drag JSON file)
2. Load WSDL structure (enter URL and sync)
3. Drag a source field to a destination field
4. Click "Edit" to add a function
5. Select function type and configure
6. Click "Save"
7. Click "Save & Export" to download mapping JSON

## Project Structure

```
soap-mapping-ui/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── ProductTabs.js
│   │   ├── SourcePanel.js
│   │   ├── DestinationPanel.js
│   │   └── FunctionEditor.js
│   ├── services/
│   │   └── wsdlParser.js
│   ├── App.js
│   ├── index.js
│   └── index.css
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
└── README.md
```

## Available Scripts

### `npm start`
Runs the app in development mode.
- Hot reload enabled
- Open http://localhost:3000
- Errors shown in console and browser

### `npm test`
Launches the test runner in interactive watch mode.

### `npm run build`
Builds the app for production to the `build` folder.
- Optimized and minified
- Ready for deployment

### `npm run eject`
⚠️ **Warning**: This is a one-way operation!
- Exposes all configuration files
- Only use if you need full control

## Deployment

### Deploy to Netlify

1. Build the project:
```bash
npm run build
```

2. Install Netlify CLI:
```bash
npm install -g netlify-cli
```

3. Deploy:
```bash
netlify deploy --prod --dir=build
```

### Deploy to Vercel

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel --prod
```

### Deploy to GitHub Pages

1. Install gh-pages:
```bash
npm install --save-dev gh-pages
```

2. Add to `package.json`:
```json
"homepage": "https://yourusername.github.io/soap-mapping-ui",
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d build"
}
```

3. Deploy:
```bash
npm run deploy
```

## Environment Variables

Create a `.env` file in the root directory for configuration:

```env
REACT_APP_API_URL=http://your-api-url.com
REACT_APP_CORS_PROXY=https://cors-anywhere.herokuapp.com/
```

Access in code:
```javascript
const apiUrl = process.env.REACT_APP_API_URL;
```

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge
- Opera

**Minimum versions:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance Tips

1. **Large JSON files**: Consider pagination for very large datasets
2. **Complex WSDL**: Tree rendering may be slow for deeply nested structures
3. **Many mappings**: Group by category for better performance

## Development Mode Features

- Hot module replacement
- Detailed error messages
- React DevTools support
- Source maps for debugging

## Production Optimizations

The build includes:
- Code minification
- Tree shaking
- Asset optimization
- Lazy loading
- Code splitting

## Next Steps

After installation:
1. Read [README.md](README.md) for usage instructions
2. Check [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for technical details
3. Review [VISUAL_GUIDE.md](VISUAL_GUIDE.md) for UI/UX information
4. Try the sample data file: `sample-data.json`

## Getting Help

If you encounter issues:
1. Check this troubleshooting guide
2. Review browser console for errors
3. Check network tab for CORS issues
4. Verify all dependencies are installed
5. Ensure Node.js version is compatible

## License

MIT License - Feel free to use and modify as needed.
