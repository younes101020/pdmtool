# Project: PHYSIQ

## 1. Project Overview

Build a simple, installable Progressive Web Application (PWA) that generates personalized strength training programs using AI and user-provided body photos.

Prioritize simplicity, maintainability and speed of implementation.

Maximum 3 main application pages.

## 2. Application Pages

### Page 1 — Authentication
- User registration.
- Login and logout.
- Persistent authentication session.
- Protected routes.

### Page 2 — Profile & Photos

Allow uploading:
- Front view.
- Side view.
- Back view.

Rules:
- Each photo is individually optional.
- At least one photo is mandatory.
- JPG, JPEG, PNG and WEBP.
- Maximum 10 MB per photo.
- Preview and delete photos.

Collect:
- Fitness goal: muscle gain, hypertrophy or general fitness.
- Experience: beginner, intermediate or advanced.
- Training sessions per week.
- Available equipment: gym or home.
- Physical limitations or injuries (optional).

### Page 3 — Training Program

Display the generated program:
- Training sessions.
- Targeted muscle groups.
- Exercises and descriptions.
- Sets and repetitions.
- Rest periods.
- Execution instructions.

Allow program regeneration.

## 3. Technical Stack

Use the following stack:

- Frontend: React.
- Language: TypeScript.
- Build tool: Vite.
- Routing: TanStack Router.
- Data fetching and mutations: TanStack Query.
- Forms: TanStack Form.
- Styling: Tailwind CSS.
- UI components: shadcn/ui.
- Backend: Node.js with Fastify.
- Database: PostgreSQL.
- ORM: Drizzle ORM.
- Authentication: Better Auth.
- File storage: S3-compatible private object storage.
- AI: OpenAI API with vision capabilities.
- PWA: Vite PWA Plugin with Workbox.
- Deployment: Docker-compatible hosting.

Do not use Supabase.

Do not use Next.js.

Do not introduce additional infrastructure unless strictly necessary.

## 4. Architecture

Use a simple monorepo structure:

- `apps/web/`: React frontend.
- `apps/api/`: Fastify backend.
- `packages/shared/`: shared types and validation schemas.

Frontend:
- TanStack Router for routing.
- TanStack Query for server state.
- TanStack Form for forms.

Backend:
- REST API.
- Authentication and authorization.
- Database access.
- Private photo storage.
- OpenAI integration.

All sensitive operations and AI calls must happen server-side.

## 5. Data Model

### users
Managed by Better Auth.

### profiles
- id
- user_id
- fitness_goal
- experience_level
- training_frequency
- available_equipment
- physical_limitations
- created_at
- updated_at

### photos
- id
- user_id
- photo_type (front, side, back)
- storage_key
- created_at

### training_programs
- id
- user_id
- program_json
- created_at

Use UUID primary keys and appropriate foreign keys.

Users can have multiple generated programs.

## 6. AI Generation

Use an OpenAI vision-capable model.

Inputs:
- Uploaded photos.
- Fitness goal.
- Experience level.
- Training frequency.
- Available equipment.
- Physical limitations.

Requirements:
- Execute AI requests server-side.
- Generate structured JSON.
- Validate output with Zod.
- Save valid programs in PostgreSQL.
- Handle invalid responses and API failures.
- Never infer precise body measurements from photos.
- Never make medical diagnoses based on photographs.
- Generate safe and realistic exercise recommendations.

## 7. PWA Requirements

The application must be a fully installable Progressive Web Application.

Requirements:
- Web App Manifest.
- Application name and icons.
- Service worker.
- HTTPS in production.
- Installability on supported browsers.
- Standalone display mode.
- Responsive mobile-first interface.
- Offline fallback page.
- Cache static application assets.
- Clear update strategy for new application versions.

Do not cache:
- Authentication tokens.
- Private user information.
- Uploaded photos.
- AI responses containing personal information.

Photo uploads and AI generation require an active internet connection.

## 8. Security & Privacy

- All application routes except authentication require authentication.
- Users can only access their own data.
- Validate permissions on every backend endpoint.
- Store photos in private S3-compatible storage.
- Use short-lived signed URLs.
- Validate file types and sizes server-side.
- Never expose API keys or storage credentials.
- Use secure HTTP-only cookies for authentication.
- Apply appropriate CSRF protection.
- Avoid storing unnecessary personal information.

## 9. UI/UX

- Modern minimalist fitness design.
- Mobile-first responsive interface.
- Simple navigation.
- Accessible components.
- Clear loading, error and empty states.
- Maximum three main pages.
- Avoid unnecessary animations and interactions.

## 10. Development Rules

- Strict TypeScript.
- Zod validation for API inputs and AI outputs.
- Reusable components.
- Minimal dependencies.
- Explicit error handling.
- Keep frontend and backend responsibilities separate.
- No unnecessary abstractions.
- No features outside MVP scope.

## 11. Environment Variables

Provide an `.env.example`:

```env
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
OPENAI_API_KEY=
S3_ENDPOINT=
S3_BUCKET=
S3_ACCESS_KEY=
S3_SECRET_KEY=
```

Never commit real secrets.

## 12. Testing

Test:
- Registration and login.
- Authentication and authorization.
- Photo upload validation.
- At least one photo requirement.
- User data isolation.
- AI response validation.
- Program generation.
- PWA manifest and service worker.
- Offline fallback.

## 13. Acceptance Criteria

The MVP is complete when:

1. Users can register and authenticate.
2. Users can upload at least one body photo.
3. Users can complete their fitness profile.
4. AI generates a personalized training program.
5. Programs are validated and persisted.
6. Users can view and regenerate programs.
7. User data remains private.
8. The application is installable as a PWA.
9. Static assets are available offline.
10. The application works on mobile and desktop.
11. No more than three main application pages exist.

## 14. Implementation Priority

1. Monorepo and project initialization.
2. Frontend foundation and routing.
3. Backend, database and authentication.
4. Profile and photo uploads.
5. AI integration.
6. Training program display.
7. PWA configuration.
8. Testing and polish.

**Final principle:** Build the simplest production-quality implementation satisfying this specification. Avoid over-engineering.