/**
 * The custom tag catalog of the Online Editor in exp_oe_tiptap: Insert custom tag and editing a custom tag open the
 * shared catalog of ezoe (javascript/customtags/exp-customtag-catalog.js, window.ExpCustomTagCatalog) with search,
 * families, favorites, recently used, live preview and a typed widget for every attribute; / at the start of an empty
 * paragraph opens it too. Settings: options.customTagCatalog { enabled, script, stylesheet, previewStylesheet,
 * slashInsert, field } from ezoe.ini [EditorSettings] CustomTagCatalog and CustomTagSlashInsert. Without them, or when
 * the catalog cannot be loaded, the classic custom tag dialog opens.
 */

const assets = ( typeof window !== 'undefined' ) ? ( window.expCustomTagCatalogAssets = window.expCustomTagCatalogAssets || {} ) : {};

function loadAsset( url, isScript ) {
    if ( assets[url] )
        return assets[url];
    assets[url] = new Promise( ( resolve, reject ) => {
        const node = document.createElement( isScript ? 'script' : 'link' );
        if ( isScript )
            node.src = url;
        else {
            node.rel = 'stylesheet';
            node.href = url;
        }
        node.onload = () => resolve();
        node.onerror = () => {
            delete assets[url];
            reject( new Error( 'Could not load ' + url ) );
        };
        document.head.appendChild( node );
    } );
    return assets[url];
}

/** The catalog settings when the catalog is switched on, else null */
export function catalogSettings( options ) {
    const s = options && options.customTagCatalog;
    return s && s.enabled && s.script ? s : null;
}

/** The catalog client of an editor instance, loaded once */
export function loadCatalog( ctx ) {
    const s = catalogSettings( ctx.options );
    if ( !s )
        return Promise.reject( new Error( 'The custom tag catalog is disabled.' ) );
    const instance = ctx.instance || ctx;
    if ( instance.customTagCatalog )
        return Promise.resolve( instance.customTagCatalog );
    return Promise.all( [ s.stylesheet ? loadAsset( s.stylesheet, false ) : Promise.resolve(), loadAsset( s.script, true ) ] ).then( () => {
        if ( !window.ExpCustomTagCatalog )
            throw new Error( 'ExpCustomTagCatalog is missing' );
        instance.customTagCatalog = instance.customTagCatalog || window.ExpCustomTagCatalog.create( {
            ezjscoreUrl: ctx.options.urls.ezjscore,
            formToken: ctx.options.formToken,
            classAttribute: s.field || '',
            previewStylesheet: s.previewStylesheet || '',
            language: ctx.options.locale || ctx.options.language || document.documentElement.lang
        } );
        return instance.customTagCatalog;
    } );
}

/** Whether a key press is / at the start of an empty paragraph (slash insert) */
export function isSlashInsert( editor, event ) {
    if ( event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey )
        return false;
    const { selection } = editor.state;
    if ( !selection.empty )
        return false;
    const parent = selection.$from.parent;
    return parent.type.name === 'paragraph' && parent.textContent.replace( /[\s\u00a0\u200b]+/g, '' ) === '' && parent.childCount === 0;
}

/** Listens for slash insert on the editor's document; open() opens the catalog to insert a tag */
export function attachSlashInsert( ctx, listen, open ) {
    const s = catalogSettings( ctx.options );
    if ( !s || !s.slashInsert )
        return;
    listen( ctx.editor.view.dom, 'keydown', ( event ) => {
        if ( isSlashInsert( ctx.editor, event ) ) {
            event.preventDefault();
            open();
        }
    } );
}
