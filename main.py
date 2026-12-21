import os
import sys
import zipfile
import tkinter as tk
from tkinter import filedialog
import pygame

pygame.init()
screen = pygame.display.set_mode((600, 400))
pygame.display.set_caption("Extract project.json from .sb3")
font = pygame.font.SysFont(None, 32)
status_font = pygame.font.SysFont(None, 24)

status_message = "Click the button to extract project.json to your Downloads folder."
status_color = (200, 200, 200)


class Button:
    def __init__(self, x, y, width, height, text, color, hover_color):
        self.rect = pygame.Rect(x, y, width, height)
        self.text = text
        self.color = color
        self.hover_color = hover_color

    def draw(self, surface):
        mouse_pos = pygame.mouse.get_pos()
        current_color = (
            self.hover_color if self.rect.collidepoint(mouse_pos) else self.color
        )
        pygame.draw.rect(surface, current_color, self.rect, border_radius=8)

        text_surf = font.render(self.text, True, (255, 255, 255))
        text_rect = text_surf.get_rect(center=self.rect.center)
        surface.blit(text_surf, text_rect)

    def is_clicked(self, event):
        if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            if self.rect.collidepoint(event.pos):
                return True
        return False


def get_unique_download_path(filename):
    downloads_dir = os.path.join(os.path.expanduser("~"), "Downloads")
    os.makedirs(downloads_dir, exist_ok=True)

    base, ext = os.path.splitext(filename)
    candidate = os.path.join(downloads_dir, filename)
    counter = 1

    while os.path.exists(candidate):
        candidate = os.path.join(downloads_dir, f"{base} ({counter}){ext}")
        counter += 1

    return candidate


def extract_project_json():
    global status_message, status_color

    root = tk.Tk()
    root.withdraw()
    sb3_path = filedialog.askopenfilename(
        title="Select a Scratch Project",
        filetypes=[("Scratch 3 Project", "*.sb3")],
    )
    root.destroy()

    if not sb3_path:
        return

    try:
        with zipfile.ZipFile(sb3_path, "r") as zf:
            if "project.json" not in zf.namelist():
                status_message = "Error: No project.json found inside this .sb3 file."
                status_color = (255, 100, 100)
                return

            output_name = os.path.splitext(os.path.basename(sb3_path))[0] + ".json"
            save_path = get_unique_download_path(output_name)

            with open(save_path, "wb") as out_file:
                out_file.write(zf.read("project.json"))

        status_message = f"Saved to Downloads: {os.path.basename(save_path)}"
        status_color = (100, 220, 100)

    except Exception as e:
        status_message = f"Failed: {str(e)}"
        status_color = (255, 100, 100)


extract_button = Button(175, 150, 250, 60, "Extract .sb3 JSON", (70, 130, 180), (100, 160, 210))

running = True
while running:
    screen.fill((30, 30, 30))

    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

        if extract_button.is_clicked(event):
            extract_project_json()

    extract_button.draw(screen)

    status_surf = status_font.render(status_message, True, status_color)
    status_rect = status_surf.get_rect(center=(300, 250))
    screen.blit(status_surf, status_rect)

    pygame.display.flip()

pygame.quit()
sys.exit()
