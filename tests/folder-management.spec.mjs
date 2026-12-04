import {expect,test} from '@playwright/test';

test('administrator creates a folder and archives a file into its collapsed unit archive',async({page})=>{
  const nodes=[
    ['root','','Repository'],['year','root','Year 1'],['semester','year','1.1'],
    ['unit','semester','CSC 101 - Test'],['paper','unit','Lecture notes','file']
  ].map(([id,parent_id,name,kind='folder'])=>({id,parent_id,name,kind,access:{mode:'open'},announcements:[]}));
  const calls=[];
  await page.addInitScript(()=>{
    localStorage.setItem('smr_session_token_v1','fixture');
    localStorage.setItem('smr_catalogue_location_v2','unit');
  });
  await page.route('**/api',async route=>{
    const {action,payload}=route.request().postDataJSON();
    let data={};
    if(action==='catalogue_snapshot') data={nodes};
    if(action==='member_catalogue_state') data={member:{member_id:'admin',is_admin:true},verified_access_ids:[]};
    if(action==='admin_drive_action'){
      calls.push(payload.action_name);
      data=payload.action_name==='archive' ? {archive_id:'archived',unit_id:'unit',node_id:'paper'} :
        {created_id:'new-folder',name:payload.name,parent_id:payload.drive_item_id};
    }
    await route.fulfill({json:{ok:true,data}});
  });
  await page.goto('http://127.0.0.1:4188');
  await page.getByRole('button',{name:'New folder',exact:true}).click();
  await page.getByLabel('New folder name').fill('Assignments');
  await page.getByRole('button',{name:'Create folder here'}).click();
  await expect(page.locator('[data-node-id="new-folder"]')).toContainText('Assignments');
  await page.locator('[data-node-id="paper"] .tree-row').click({button:'right'});
  await page.getByRole('menuitem',{name:'Archive material'}).click();
  await page.getByRole('button',{name:'Move to Archived'}).click();
  const archive=page.locator('[data-node-id="archived"]');
  await expect(archive).toHaveAttribute('aria-expanded','false');
  await archive.getByRole('button',{name:'Expand Archived'}).click();
  await expect(archive.locator('[data-node-id="paper"]')).toBeVisible();
  expect(calls).toEqual(['create_folder','archive']);
});
