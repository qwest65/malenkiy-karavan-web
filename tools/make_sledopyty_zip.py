#!/usr/bin/env python3
"""Собирает архив «Следопыты Нового года» для флешки: sledopyty/Sledopyty-karta-<метка>.zip.

Внутри папка «Следопыты-Нового-года»: карта (index.html), письма и карта А4 для печати, картинки и файл
КАК-ЗАПУСТИТЬ.txt. Архив лежит рядом со страницей, постоянная ссылка — маленький-караван.рф/sledopyty/zip/.
В имени архива метка содержимого, поэтому браузер и прокси не отдают старую копию из кэша. Скрипт сам
прописывает новую ссылку в README. Поменяли что-то в sledopyty/ — запустите заново и закоммитьте архив:

    python3 tools/make_sledopyty_zip.py

Исходники карты ведутся в репозитории qwest65/newYear (папка karta/), сюда копируются целиком.
"""
import hashlib
import io
import json
import pathlib
import re
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1] / "sledopyty"
PREFIX = "Sledopyty-karta"
README_MD = ROOT.parent / "README.md"
FOLDER = "Следопыты-Нового-года"
DATE = (2026, 1, 1, 0, 0, 0)    # одна и та же дата — архив не меняется, пока не изменились файлы

README = """Следопыты Нового года — карта Троши. Как запустить

Открыть на сайте (нужен интернет): https://маленький-караван.рф/sledopyty/
Свежий архив для флешки: https://маленький-караван.рф/sledopyty/zip/

1. Скопируйте папку целиком на флешку (или на компьютер панели). Интернет не нужен.
2. Откройте файл index.html в браузере Edge (двойной щелчок или правой кнопкой: «Открыть с помощью» → Edge).
3. Появится список встреч. Встреча в жёлтой рамке — следующая по плану. Нажмите ∨ на пульте — она начнётся
   и страница развернётся на весь экран. Другую встречу можно выбрать касанием или цифрой 1–9.

Пульт (кликер):
  ∨  (Page Down)  — дальше
  ∧  (Page Up)    — назад
  □  (F5)         — на весь экран / обратно
Клавиатура: B или точка — чёрный экран (на время игры или мастерской), ещё раз — вернуть;
M — к списку встреч; P — музыка пуск/пауза; H — все клавиши.

Порядок встречи с остановкой (на каждый шаг ∨):
  1. Карта: Троша ждёт, следующая остановка под снегом со знаком «?».
  2. Прилетает конверт — воспитатель читает бумажное письмо (письма: кнопка «Письма Троши для печати»).
  3. Конверт открывается — подсказка (снежинка, тюльпан, ромб, лента, снег, открытка).
  4. Портреты героев: дети ищут подсказку на одежде. Нажатие на портрет — увеличить.
  5. Лупа приближает примету.
  6. «Кто из них?» — три пары, дети нажимают на панели. Если не выбрали — ∨ покажет ответ.
  7. Имена героев. Дети говорят: «Мы узнали…, потому что заметили…»
  8. Карта: Троша идёт по тропинке, снег тает, появляется символ.
  9. Карточка остановки: сказка, музыка, игра, мастерская.
 10. Троша прощается. ∨ — обратно к списку встреч.

Музыка: положите записи в папку assets/music с такими именами —
  rus.mp3 (балалайка), tat.mp3 (татарская гармонь), chu.mp3 (чувашский наигрыш),
  bash.mp3 (курай), mari.mp3 (марийские гусли), udm.mp3 (удмуртская мелодия).
В карточке остановки появится кнопка «Слушать». Нет файла — кнопки нет, всё остальное работает.

Портреты лежат в assets/heroes: <народ>_ded.jpg и <народ>_girl.jpg
(rus, tat, chu, bash, mari, udm). Чтобы заменить портрет, положите новый файл с тем же именем.

Звук включается после первого нажатия кнопки — это нормально для браузера.
"""


def add(z, name, data):
    info = zipfile.ZipInfo(f"{FOLDER}/{name}", DATE)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    z.writestr(info, data)


def is_dl(p):
    """Страница скачивания sledopyty/zip/ в архив не входит (в ней лежит имя самого архива)."""
    return p.relative_to(ROOT).parts[0] == "zip"


def build(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        add(z, "КАК-ЗАПУСТИТЬ.txt", README.encode("utf-8"))
        for p in files:
            add(z, p.relative_to(ROOT).as_posix(), p.read_bytes())
    return buf.getvalue()


def main():
    files = sorted(p for p in ROOT.rglob("*") if p.is_file() and not p.name.startswith(PREFIX) and not is_dl(p))
    data = build(files)
    name = f"{PREFIX}-{hashlib.sha256(data).hexdigest()[:8]}.zip"
    for old in ROOT.glob(f"{PREFIX}*.zip"):
        old.unlink()
    (ROOT / name).write_bytes(data)
    (ROOT / "zip" / "latest.json").write_text(json.dumps({"file": name}, ensure_ascii=False) + "\n", encoding="utf-8")
    md = README_MD.read_text(encoding="utf-8")
    # меняем только ссылки на файл на сайте (…/sledopyty/Sledopyty-karta-<метка>.zip); постоянную ссылку на релиз не трогаем
    md = re.sub(rf"sledopyty/{PREFIX}(-[0-9a-f]{{8}})?\.zip", f"sledopyty/{name}", md)
    README_MD.write_text(md, encoding="utf-8")
    print(f"{name}: {len(files)} файлов, {len(data) / 1e6:.1f} МБ; ссылка в README обновлена")


if __name__ == "__main__":
    main()
