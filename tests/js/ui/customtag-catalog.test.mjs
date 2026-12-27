/**
 * UI tests of the custom tag catalog (node --test, happy-dom): with ezoe.ini [EditorSettings] CustomTagCatalog on,
 * Insert custom tag and editing a tag go through ezoe's shared catalog (window.ExpCustomTagCatalog, stubbed here),
 * / in an empty paragraph opens it to insert, the values it returns are written as ezoe's markup, and without the
 * setting the classic dialog stays.
 *
 * @license GPL-2.0-or-later
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { GlobalRegistrator } from '@happy-dom/global-registrator';

let X, form, calls;

const SCRIPT = '/extension/ezoe/design/standard/javascript/customtags/exp-customtag-catalog.js';
const STYLE = '/extension/ezoe/design/standard/stylesheets/customtags/exp-customtag-catalog.css';

before( async () => {
    GlobalRegistrator.register( { url: 'https://example.test/admin/content/edit/1/1' } );
    // the assets count as loaded; the catalog is a stub that answers at once
    window.expCustomTagCatalogAssets = { [SCRIPT]: Promise.resolve(), [STYLE]: Promise.resolve() };
    window.ExpCustomTagCatalog = {
        create: ( options ) => ( {
            options,
            insert: ( request ) => { calls.push( [ 'insert', request ] ); if ( calls.answer ) request.onSubmit( calls.answer.tag, calls.answer.values ); },
            edit: ( request ) => { calls.push( [ 'edit', request ] ); if ( calls.answer ) request.onSubmit( calls.answer.tag, calls.answer.values ); }
        } )
    };
    X = ( await import( '../../../src/js/index.js' ) ).default;
} );
after( async () => {
    for ( const i of X.instances.slice() )
        X.destroy( i.textarea );
    await GlobalRegistrator.unregister();
} );

beforeEach( () => {
    for ( const i of X.instances.slice() )
        X.destroy( i.textarea );
    document.body.innerHTML = '';
    form = document.createElement( 'form' );
    document.body.appendChild( form );
    calls = [];
} );

function textarea( html ) {
    const t = document.createElement( 'textarea' );
    t.id = t.name = 'ContentObjectAttribute_data_text_' + Math.floor( Math.random() * 1e6 );
    t.value = html;
    form.appendChild( t );
    return t;
}

const TAGS = [
    { name: 'factbox', title: 'Fact box', inline: false, icon: '', hidden: false, preview: '', attributes: [ { id: 'title', name: 'Title', type: 'text' } ] },
    { name: 'strike', title: 'strike', inline: true, icon: '', hidden: false, preview: '', attributes: [] }
];
const CATALOG = { enabled: true, script: SCRIPT, stylesheet: STYLE, previewStylesheet: '', slashInsert: true, field: 'article/body' };
const OPTIONS = {
    attributeId: 42, contentObjectId: 1, version: 1, language: 'eng-GB', rows: 10, buttons: [ 'custom' ],
    urls: { root: '/', ezoe: '/ezoe/', ezjscore: '/ezjscore/' }, formToken: 'TOKEN', i18n: {}, locale: 'en-GB',
    ai: { enabled: false }, customTags: TAGS, customTagCatalog: CATALOG
};

function caretIn( inst, text ) {
    let at = null;
    inst.editor.state.doc.descendants( ( n, pos ) => {
        if ( at === null && n.isText && n.text.indexOf( text ) !== -1 )
            at = pos + 1;
    } );
    inst.editor.commands.setTextSelection( at );
}

const tick = () => new Promise( ( resolve ) => setTimeout( resolve, 0 ) );

test( 'editing a custom tag opens its form in the catalog with the stored values and writes the new ones', async () => {
    const inst = X.init( textarea( '<div type="custom" class="ezoeItemCustomTag factbox" customattributes="title|Old"><p>box</p></div>' ), OPTIONS );
    caretIn( inst, 'box' );
    calls.answer = { tag: { name: 'factbox', inline: false }, values: { title: 'New "one"' } };
    inst.ctx.dialogs.customTag( inst.ctx );
    await tick();
    assert.equal( calls.length, 1 );
    assert.equal( calls[0][0], 'edit' );
    assert.equal( calls[0][1].name, 'factbox' );
    assert.deepEqual( calls[0][1].values, { title: 'Old' } );
    inst.sync();
    assert.match( inst.textarea.value, /customattributes="title\|New &quot;one&quot;"/ );
    assert.equal( inst.customTagCatalog.options.classAttribute, 'article/body' );
    assert.equal( inst.customTagCatalog.options.formToken, 'TOKEN' );
} );

test( 'slash at the start of an empty paragraph opens the catalog to insert, inside the enclosing tag', async () => {
    const inst = X.init( textarea( '<div type="custom" class="ezoeItemCustomTag factbox"><p>box</p></div>' ), OPTIONS );
    // an empty paragraph after "box", inside the tag
    let end = null;
    inst.editor.state.doc.descendants( ( n, pos ) => {
        if ( end === null && n.isText && n.text === 'box' )
            end = pos + 3;
    } );
    inst.editor.commands.setTextSelection( end );
    inst.editor.commands.splitBlock();
    const event = new KeyboardEvent( 'keydown', { key: '/', bubbles: true, cancelable: true } );
    inst.editor.view.dom.dispatchEvent( event );
    await tick();
    assert.equal( event.defaultPrevented, true );
    assert.equal( calls.length, 1 );
    assert.equal( calls[0][0], 'insert' );
    assert.equal( calls[0][1].parent, 'factbox' );
    assert.equal( calls[0][1].inlineOnly, false );
} );

test( 'slash in a paragraph with text types a slash', async () => {
    const inst = X.init( textarea( '<p>text</p>' ), OPTIONS );
    caretIn( inst, 'text' );
    const event = new KeyboardEvent( 'keydown', { key: '/', bubbles: true, cancelable: true } );
    inst.editor.view.dom.dispatchEvent( event );
    await tick();
    assert.equal( event.defaultPrevented, false );
    assert.equal( calls.length, 0 );
} );

test( 'a tag chosen in the catalog is inserted as ezoe markup', async () => {
    const inst = X.init( textarea( '<p>one</p>' ), OPTIONS );
    caretIn( inst, 'one' );
    calls.answer = { tag: { name: 'factbox', inline: false }, values: { title: 'T' } };
    inst.ctx.dialogs.customTag( inst.ctx, 'insert' );
    await tick();
    inst.sync();
    assert.match( inst.textarea.value, /<div[^>]*class="ezoeItemCustomTag factbox"[^>]*customattributes="title\|T"/ );
} );

test( 'without the catalog setting the classic dialog opens', async () => {
    const inst = X.init( textarea( '<p>one</p>' ), Object.assign( {}, OPTIONS, { customTagCatalog: null } ) );
    caretIn( inst, 'one' );
    inst.ctx.dialogs.customTag( inst.ctx );
    await tick();
    assert.equal( calls.length, 0 );
    assert.ok( document.querySelector( '.exp-oe-dialog' ), 'the classic dialog is open' );
} );

test( 'when the catalog script cannot be loaded or gives no catalog the classic dialog opens', async () => {
    const missing = '/missing/exp-customtag-catalog.js', empty = '/empty/exp-customtag-catalog.js';
    const failed = Promise.reject( new Error( 'Could not load ' + missing ) );
    failed.catch( () => {} );
    Object.assign( window.expCustomTagCatalogAssets, { [missing]: failed, [empty]: Promise.resolve() } );
    const stub = window.ExpCustomTagCatalog;
    try {
        window.ExpCustomTagCatalog = undefined;
        for ( const script of [ missing, empty ] ) {
            document.querySelectorAll( '.exp-oe-dialog' ).forEach( ( d ) => d.remove() );
            const inst = X.init( textarea( '<p>one</p>' ), Object.assign( {}, OPTIONS, { customTagCatalog: Object.assign( {}, CATALOG, { script } ) } ) );
            caretIn( inst, 'one' );
            inst.ctx.dialogs.customTag( inst.ctx );
            await tick();
            assert.equal( calls.length, 0 );
            assert.ok( document.querySelector( '.exp-oe-dialog' ), 'the classic dialog is open: ' + script );
        }
    } finally {
        window.ExpCustomTagCatalog = stub;
    }
} );
