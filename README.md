# Город для всех

Командная игра на 45 минут для 3–4 команд по 5–7 человек. Ведущий создаёт урок, раздаёт коды и открывает мультиборд. Команды делят бюджет, строят город и узнают свою концовку. Памятки для печати доступны на сайте.

## Публикация

Страницы и изображения размещаются на [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). [Cloudflare Worker и D1](https://developers.cloudflare.com/d1/) хранят общий урок и обновляют данные на устройствах команд.

1. Поместите содержимое папки `city-lesson`, включая `.github`, в корень репозитория GitHub с основной веткой `main`. В **Settings → Pages → Build and deployment** выберите **GitHub Actions**.
2. Создайте базу Cloudflare командами ниже. Перед миграцией в `wrangler.toml` укажите выданный `database_id` и адрес GitHub Pages в `PAGES_ORIGIN`, например `https://school.github.io` без имени репозитория и завершающей косой черты. Команды запускайте из папки проекта:

   ```sh
   npx wrangler@4 login
   npx wrangler@4 d1 create city-lesson
   # Внесите выданный database_id в wrangler.toml
   npx wrangler@4 d1 migrations apply DB --remote
   npx wrangler@4 deploy
   ```

3. В **Settings → Secrets and variables → Actions → Variables** добавьте переменную `CITY_API_ORIGIN` с HTTPS-адресом опубликованного Worker, без пути. Запустите **Actions → Publish to GitHub Pages → Run workflow**. Ссылка на игру появится в результате запуска.
4. Для проверки откройте игру на компьютере, создайте урок и войдите по коду команды на телефоне. Убедитесь, что мультиборд и телефон видят запущенный ведущим таймер.

## На уроке

Раздайте ссылки или полные коды до запуска таймера. Стартовые 20 баллов можно начислить с 8-й минуты. Строительство открыто с 12-й по 30-ю минуту. На 30-й минуте появляются концовки, с 36-й по 45-ю на мультиборде идёт обсуждение. Панель ведущего сохраняется в браузере, в котором создан урок.
