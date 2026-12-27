<?php
/**
 * The custom tag catalog is ezoe's, from the release that ships it on. The editor template's customTagCatalog block,
 * rendered with the kernel under test: switched on when ezoe has the setting, the script and the server function, and
 * switched off, in valid JSON, with an ezoe that has none of them (Exponential 6.0.14 and older), where the classic
 * dialog stays.
 *
 * @license GPL-2.0-or-later
 */
use PHPUnit\Framework\TestCase;

class CustomTagCatalogFallbackTest extends TestCase
{
    public function testTheCatalogIsOnOnlyWithAnEzoeThatHasIt()
    {
        $template = (string) file_get_contents( EXP_OE_TIPTAP_TEST_EXTENSION . '/design/standard/templates/content/datatype/edit/ezxmltext_exp_oe_tiptap_editor.tpl' );
        $this->assertSame( 1, preg_match( '/"customTagCatalog": (\{ldelim\}.*?\{rdelim\}),/s', $template, $m ) );
        $ezoe = EXP_OE_TIPTAP_TEST_ROOT . '/extension/ezoe/';
        $setting = preg_match( '/^CustomTagCatalog=enabled/m', (string) file_get_contents( $ezoe . 'settings/ezoe.ini' ) ) === 1;
        $script = is_file( $ezoe . 'design/standard/javascript/customtags/exp-customtag-catalog.js' );
        $endpoint = strpos( (string) file_get_contents( $ezoe . 'settings/ezjscore.ini.append.php' ), '[ezjscServer_expcustomtag]' ) !== false;
        $this->assertSame( array( $setting, $setting ), array( $script, $endpoint ), 'ezoe ships setting, script and server function together' );

        // the design lookup and the object need an installation; the settings are read by the kernel's own operators
        $source = str_replace( "|ezdesign( 'no' )", '', $m[1] );
        $source = preg_replace( '/concat\( \$attribute.*?identifier \)/', "'article/body'", $source );
        $this->assertStringNotContainsString( '$attribute', $source );
        $file = tempnam( sys_get_temp_dir(), 'tiptap' ) . '.tpl';
        file_put_contents( $file, $source );
        try
        {
            $tpl = eZTemplate::factory();
            $tpl->setAutoloadPathList( array( 'extension/ezjscore/autoloads/' ) );   // json_encode
            $tpl->autoload();
            $json = (string) $tpl->fetch( 'file:' . $file );
        }
        finally
        {
            unlink( $file );
            unlink( substr( $file, 0, -4 ) );
            eZTemplate::resetInstance();
        }
        $options = json_decode( $json, true );
        $this->assertIsArray( $options, 'valid JSON: ' . $json );
        $this->assertSame( $setting, $options['enabled'] );
        $this->assertSame( $setting, $options['slashInsert'] );
        $this->assertSame( 'article/body', $options['field'] );
    }
}
