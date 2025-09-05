# Unity Gamify UI

Angular application for loading Unity WebGL builds with AlephScript integration for gamification and real-time communication.

## Overview

Unity Gamify UI is a web-based player that serves as a bridge between Unity WebGL games and the AlephScript ecosystem. It provides:

- **Unity WebGL Player**: Load and run Unity games in the browser
- **AlephScript Integration**: Real-time communication with socket.io servers
- **Gamification Features**: Connect to the broader gamification ecosystem
- **Bidirectional Communication**: Unity ↔ Angular ↔ Socket.IO

## Architecture

```
Unity WebGL Build
       ↕ (JavaScript Bridge)
   Angular App
       ↕ (Socket.IO)  
  AlephScript Server
       ↕
  External Systems
```

## Features

- **Project Management**: Browse and load Unity WebGL builds
- **Real-time Communication**: Socket.IO integration with three channels (app, sys, ui)
- **Unity Bridge**: JavaScript communication layer between Unity and Angular
- **Responsive Design**: Works on desktop and mobile devices
- **Debug Tools**: Communication log and debugging panels

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Angular CLI 19+
- Unity WebGL builds to load

### Installation

```bash
cd packages/unity-gamify-ui
npm install
```

### Development

```bash
# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

The development server will run on `http://localhost:4201` by default.

## Unity Integration

### Unity Side (C#)

Your Unity project should include the AlephScript Unity package and implement communication handlers:

```csharp
public class AlephScriptReceiver : MonoBehaviour
{
    void OnMessageFromAngular(string message)
    {
        var data = JsonUtility.FromJson<MessageData>(message);
        // Handle message from Angular
    }
    
    void SendMessageToAngular(object data)
    {
        var json = JsonUtility.ToJson(data);
        // This calls the JavaScript function
        Application.ExternalCall("ReceiveMessageFromUnity", json);
    }
}
```

### Angular Side

The UnityBridgeService handles all communication:

```typescript
// Send message to Unity
unityBridgeService.sendMessage('AlephScriptReceiver', 'OnMessageFromAngular', jsonData);

// Receive messages from Unity
unityBridgeService.messages$.subscribe(message => {
    console.log('From Unity:', message);
});
```

## AlephScript Integration

The app connects to AlephScript servers using three channels:

- **app**: Application-level messages and commands
- **sys**: System events and orchestration
- **ui**: User interface updates and interactions

```typescript
// Connect to AlephScript
alephScriptService.connect();

// Send to specific channel
alephScriptService.sendToChannel('app', {
    type: 'unity-event',
    data: unityMessage
});
```

## Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── project-list/          # Browse Unity projects
│   │   └── unity-player/          # Unity WebGL player
│   ├── services/
│   │   ├── aleph-script.service.ts    # Socket.IO integration
│   │   ├── unity-bridge.service.ts    # Unity communication
│   │   ├── unity-projects.service.ts  # Project management
│   │   └── navigation.service.ts      # App navigation
│   └── app.component.ts           # Main app component
└── assets/
    └── unity-builds/              # Unity WebGL builds
```

## Configuration

### Environment Variables

Create environment files for different deployments:

```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  alephScript: {
    serverUrl: 'ws://localhost:3000',
    namespace: '/alephscript'
  }
};
```

### Unity Build Setup

Place Unity WebGL builds in the following structure:

```
src/assets/unity-builds/
└── your-project/
    ├── Build/
    │   ├── Build.data
    │   ├── Build.framework.js
    │   ├── Build.loader.js
    │   └── Build.wasm
    └── index.html
```

## Communication Protocol

### Angular → Unity

```json
{
  "type": "message-type",
  "data": { ... },
  "timestamp": 1640995200000
}
```

### Unity → Angular

```json
{
  "type": "unity-event",
  "event": "game-state-changed",
  "data": { ... },
  "timestamp": 1640995200000
}
```

### Angular → AlephScript

```json
{
  "type": "unity-message",
  "channel": "app",
  "source": "unity-player",
  "data": { ... },
  "timestamp": 1640995200000
}
```

## Development Notes

### Testing Unity Communication

1. Use the communication panel in the app
2. Send test messages using the "Send Test" button
3. Check Unity console for received messages
4. Monitor the message log for bidirectional communication

### Debugging

- Enable Angular dev tools for component inspection
- Use Unity console for Unity-side debugging
- Check browser console for JavaScript bridge errors
- Monitor network tab for Socket.IO connection issues

## Integration with MultiUIGameManager

This UI can be integrated with the broader gamification system:

```typescript
// In state-machine-mcp-driver
import { UnityGamificationUI } from './ui/UnityGamificationUI';

const multiUIManager = new MultiUIGameManager(runtime, mcpAdapter, orchestrator, {
  uis: [
    {
      id: 'unity-player',
      type: 'unity',
      config: {
        gameTitle: 'Unity WebGL Game',
        port: 4201,
        staticDir: './packages/unity-gamify-ui/dist'
      }
    }
  ]
});
```

## Contributing

1. Follow the Angular style guide
2. Add unit tests for new services
3. Update documentation for new features
4. Test Unity communication thoroughly

## License

MIT License - see LICENSE.md for details
