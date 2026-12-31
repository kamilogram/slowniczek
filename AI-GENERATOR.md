# Generator AI – OpenRouter i Groq

Aplikacja używa **OpenAI GPT-OSS-120B** przez OpenRouter (model `openai/gpt-oss-120b:free`). W trybie automatycznym po nieudanej odpowiedzi próbuje Groq, o ile jego klucz jest skonfigurowany. Można także wybrać jednego dostawcę ręcznie. Bez zmian w pozostałych trybach nauki.

## Instalacja prywatnego serwera (jednorazowa)

1. Utwórz bezpłatne konto OpenRouter na https://openrouter.ai/keys i wygeneruj klucz. Opcjonalnie zachowaj własny klucz Groq. Nie wpisuj tych kluczy do aplikacji ani do GitHuba.
2. Utwórz konto Cloudflare, wybierz Workers Free i zaloguj się lokalnie przez Wrangler. Z katalogu repozytorium wykonaj:
   ```sh
   cd worker
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put OPENROUTER_API_KEY
   npx wrangler secret put APP_ACCESS_TOKEN
   # Opcjonalnie:
   npx wrangler secret put GROQ_API_KEY
   ```
   Jako APP_ACCESS_TOKEN użyj niezależnego losowego hasła o długości co najmniej 24 znaków, np. wygenerowanego w menedżerze haseł. Nie używaj klucza OpenRouter jako hasła. Wrangler zapyta o wartości sekretów; nie wklejaj ich do poleceń, repozytorium lub czatu.
3. Skopiuj adres HTTPS Workera wypisany przez Wrangler (bez końcowej ścieżki).
4. Na telefonie w Słowappce wybierz **Generuj pakiet z AI**, podaj adres Workera oraz osobisty kod APP_ACCESS_TOKEN i zapisz ustawienia. Kod jest przechowywany lokalnie w przeglądarce; nie jest to klucz dostawcy. Jeśli zmienisz telefon lub wyczyścisz dane przeglądarki, skonfiguruj go ponownie. Nie udostępniaj kodu innym.
5. W ustawieniach AI wybierz OpenRouter lub tryb automatyczny i wygeneruj pakiet.

Worker akceptuje tylko wskazane źródła (domyślnie https://kamilogram.github.io i http://localhost:5173) i wymaga prywatnego kodu również przy bezpośrednim wywołaniu API. Dla innego hostingu uzupełnij ALLOWED_ORIGINS w worker/wrangler.toml przed wdrożeniem. Klucze API dostawców istnieją tylko jako sekrety Workera. Nie publikuj plików z sekretami.

## Limity i koszty

Bezpłatne modele i hosting mają limity i nie gwarantują dostępności. Aplikacja nie przełącza na płatne modele OpenRouter. Groq awaryjnie używa modelu openai/gpt-oss-120b i rozliczanie zależy od konfiguracji Twojego konta Groq; jeśli chcesz uniknąć jakichkolwiek opłat, nie włączaj płatnego planu dostawcy i wybierz OpenRouter bez Groq. Żądania generowania są dzielone na maksymalnie 25 wpisów, a każdy fragment liczy się do limitu API. W razie błędu nie zapisujemy niekompletnego pakietu.

## Testy

```sh
node --test worker/index.test.js
npm ci
npm run build
npm run dev
```

Publikacja GitHub Pages jest ograniczona do master. Do czasu skonfigurowania Workera i świadomego połączenia gałęzi obecna wersja produkcyjna pozostaje bez zmian. Jeśli wcześniejszy klucz Groq znajdował się w opublikowanym bundle Vite, unieważnij go i utwórz nowy po przejściu na Worker.
