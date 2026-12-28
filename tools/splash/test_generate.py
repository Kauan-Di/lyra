import unittest

import generate


class GenerateTest(unittest.TestCase):
    def test_index_has_the_links_of_every_screen(self):
        html = generate.INDEX.read_text(encoding='utf-8')

        self.assertEqual(html, generate.with_links(html))

    def test_every_screen_has_its_image(self):
        names = {generate.image_name(*screen) for screen in generate.screens()}

        self.assertEqual(names, {image.name for image in generate.IMAGES.glob('*.png')})


if __name__ == '__main__':
    unittest.main()
